// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/**
 * The avatar library. Every entry is alive: it runs on the same rig as Momi (momi.html).
 *
 *   <Momi mood="fox" size={120} />          a friend at rest
 *   <Momi mood="fox.happy" size={120} />    a friend in any of Momi's moods
 *   <MomiGrid moods={['fox', 'owl.clap']} cols={2} width={240} cell={104} />
 *
 * A friend's drawing and rig are in friends/<id>.js, kept in both public/friends/
 * and modules/momi-usage/android/src/main/assets/friends/.
 */
export type Mood = 'idle' | 'welcome' | 'hi' | 'happy' | 'great' | 'clap' | 'talk' | 'wink' | 'sleep' | 'moody' | 'wow' | 'sad' | 'bad' | 'scroll' | 'toomuch' | 'congrats' | 'hooray' | 'bored';

export const FRIENDS = [
  { id: 'deer', name: 'Deer' }, { id: 'hippo', name: 'Hippo' }, { id: 'lion', name: 'Lion' },
  { id: 'bear', name: 'Bear' }, { id: 'peacock', name: 'Peacock' }, { id: 'octopus', name: 'Octopus' },
  { id: 'panda', name: 'Panda' }, { id: 'monkey', name: 'Monkey' }, { id: 'polarBear', name: 'Polar bear' },
  { id: 'owl', name: 'Owl' }, { id: 'fox', name: 'Fox' }, { id: 'locked', name: 'Locked' },
] as const;

export type FriendId = (typeof FRIENDS)[number]['id'];
export type Avatar = Mood | FriendId | `${FriendId}.${Mood}`;

/** The moods a person can pick as their profile picture. The last one is earned with a streak. */
export const PICTURES: Mood[] = ['idle', 'hi', 'happy', 'great', 'clap', 'talk', 'wink', 'wow', 'sleep', 'sad', 'moody', 'congrats'];
/** The friends a person can pick. 'locked' is the placeholder for one not yet earned. */
export const FRIEND_PICTURES: FriendId[] = FRIENDS.map((f) => f.id).filter((id) => id !== 'locked');

/** A new install starts with one of the animated friends, chosen at random. Anyone can change it in Edit profile. */
export const randomFriend = (): FriendId => FRIEND_PICTURES[Math.floor(Math.random() * FRIEND_PICTURES.length)];

/** The friends drawn sitting down. Home shows one, the next each time the app is opened, starting with the panda. */
export const SITTERS: FriendId[] = ['panda', 'bear', 'lion', 'monkey', 'hippo', 'polarBear', 'owl', 'fox'];

export const isFriend = (id: string) => (FRIEND_PICTURES as string[]).includes(id);
export const picture = (id: string): Avatar => (isFriend(id) || (PICTURES as string[]).includes(id) ? (id as Avatar) : 'idle');
