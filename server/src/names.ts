/** The rules for a display name, the only name strangers ever see (BUILD_PLAN.md P4-02). */
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { z } from 'zod';

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

/** True for swear words and slurs, however they are spelt. */
export const rude = (text: string) => matcher.hasMatch(text);

/** A country or region, used to group the boards. Empty clears it. */
export const Place = z.string().trim().max(60).refine((place) => !matcher.hasMatch(place), 'Choose a different place name.');

export const DisplayName = z.string().trim().min(2).max(20)
  // Letters, numbers, spaces and a little punctuation: no room for an email, a link or invisible characters
  .regex(/^[\p{L}\p{M}\p{N} _'-]+$/u, 'Use letters, numbers, spaces, - _ or \'')
  .refine((name) => (name.match(/\p{N}/gu)?.length ?? 0) < 7, 'Do not put a phone number in your name.')
  .refine((name) => !matcher.hasMatch(name), 'Choose a different name.');
