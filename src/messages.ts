/** Everything MOMI says, built from what the person told us and what their phone shows. */
type Answers = Record<string, any>;
const pick = (list: string[], seed: number) => list[Math.abs(seed) % list.length];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
export const time = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`);

const HELLO: Record<string, string> = { kenya: 'Sasa', tanzania: 'Mambo', uganda: 'Gyebale', nigeria: 'How far', ghana: 'Chale', 'south africa': 'Howzit', india: 'Namaste', france: 'Salut', spain: 'Hola', mexico: 'Hola', brazil: 'Oi', germany: 'Hallo', japan: 'Konnichiwa' };
const hello = (a: Answers) => HELLO[String(a.country || '').trim().toLowerCase()];
const heavy = (a: Answers) => Number(a.hours) >= 6 || a.checks === 'Constantly' || a.checks === 'Every few minutes';
const stuck = (a: Answers) => a.hardness === 'Very hard' || a.hardness === "I can't stop";
const busy = (a: Answers) => (a.occupation === 'Student' ? 'between classes' : a.occupation === 'Working' ? 'around work' : a.occupation === 'Self-employed' ? 'while you run your own thing' : a.occupation === 'At home' ? 'during long days at home' : 'in your days');

/** Momi's reply to one sign-up answer. It takes the earlier answers into account. */
export function reply(key: string, a: Answers): string {
  const n = String(a.name || 'friend').trim();
  const v = a[key];
  const age = Number(a.age), h = Number(a.hours);
  const s = hash(`${key}|${n}|${JSON.stringify(v)}|${a.age}|${a.country}`);
  const say = (...l: string[]) => pick(l, s);
  switch (key) {
    case 'name': return say(`Hey ${n}! I'm Momi. So happy you're here.`, `${n}! I like that name. Let's win your time back.`, `Nice to meet you, ${n}. I've been waiting for you.`);
    case 'age':
      if (age < 18) return say(`${age}, ${n}! Build this habit now and school, sleep and friends all get easier.`);
      if (age < 25) return say(`${age}! These are big years, ${n}. Let's not scroll past them.`);
      if (age < 40) return say(`${age}, ${n}. Plenty on your plate, and plenty of life to claim back.`);
      return say(`${age} and still choosing better, ${n}. I respect that.`);
    case 'gender': return v === 'Woman' ? say(`Love it, ${n}. Your time is yours, queen.`) : v === 'Man' ? say(`Solid, ${n}. Let's get you your hours back, boss.`) : say(`Thanks, ${n}. Come exactly as you are.`);
    case 'country': return hello(a) ? `${hello(a)}, ${n}! ${v} has too much going on outside to watch it through a screen.` : say(`${v}! I bet there's plenty to do there with your phone down, ${n}.`, `Greetings to ${v}, ${n}. Let's get you out into it.`);
    case 'occupation': return v === 'Student' ? `A student${age ? ` at ${age}` : ''}! Focus is your superpower, ${n}. Let's guard it.` : v === 'Working' ? `Work already takes your best hours, ${n}. Your phone doesn't get the rest.` : v === 'Self-employed' ? `Your time is literally your money, ${n}. Let's protect it.` : v === 'At home' ? `Home days can blur into scrolling, ${n}. We'll give them some shape.` : `Whatever you're up to, ${n}, your time is worth guarding.`;
    case 'hours':
      if (h <= 2) return `Only ${h}h, ${n}? You're already ahead. We'll keep it that way.`;
      if (h <= 5) return `${h} hours a day ${busy(a)}. That's a sneaky amount, ${n}.`;
      return `${h} hours?! Okay ${n}, deep breath. We've got real time to win back.`;
    case 'checks': return v === 'A few times a day' ? `Just a few times? Calm hands, ${n}. I like it.` : v === 'Every hour' ? `Every hour adds up fast ${busy(a)}, ${n}.` : h >= 6 ? `${v}, and ${h} hours a day. Those apps have a grip, ${n}. Let's loosen it.` : `${v}? Your thumb is working overtime, ${n}.`;
    case 'hardness': return v === 'Easy' ? (heavy(a) ? `Easy, you say? With that much scrolling, ${n}, let's test it together.` : `Nice, ${n}. A little structure will go a long way.`) : v === 'A bit hard' ? `A little tug is normal, ${n}. I'll tug back.` : `That took honesty, ${n}. When time's up, I'll step in so you don't have to fight alone.`;
    case 'times': {
      const t: string[] = v;
      return t.length > 2 ? `Morning to night, huh ${n}? We'll take it one moment at a time.` : t.includes('In bed') ? `Bedtime scrolling steals your sleep, ${n}. That's the first one we rescue.` : t.includes('At work or school') ? `Scrolling ${a.occupation === 'Student' ? 'in class' : 'on the clock'}? I'll be your lookout, ${n}.` : t.includes('Waking up') ? `Let your morning belong to you first, ${n}.` : `Evenings are for living, ${n}. Let's keep yours.`;
    }
    case 'goals': return `${(v as string[]).join(', ')}. ${stuck(a) ? "We'll get there step by step" : "Let's go get it"}, ${n}!`;
    default: return say(`Got it, ${n}.`);
  }
}

/** The line before the projection. */
export function shock(a: Answers): string {
  const n = String(a.name || 'friend').trim();
  const h = Number(a.hours || 4), age = Number(a.age || 25);
  const days = Math.round((h * 365) / 24);
  const years = Math.round((h / 24) * Math.max(1, 80 - age) * 10) / 10;
  if (years >= 5) return `Holy moly, ${n}! At this pace that's ${years} years of your life. Yes, ${years} YEARS, just looking down at a screen.`;
  if (years >= 2) return `Wait, ${n}... ${years} years of your life on this phone? That's ${days} days every single year.`;
  return `Good news, ${n}: you're not in deep. It's still ${days} days a year though, and I want them back for you.`;
}

export type Numbers = { name: string; used: number; limit: number; yesterday?: number; lastWeek?: number; top?: string; streak: number; goals?: string[]; hour: number };

/** A fresh line about today. A new seed always gives a different one. */
export function coach(d: Numbers, seed: number, about: 'today' | 'week' = 'today'): string {
  const n = d.name || 'friend';
  const { used, limit, hour } = d;
  const left = Math.max(0, limit - used);
  const part = hour < 5 ? 'late' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  // Scrambled per slot, so the parts do not cycle round together. The greeting simply rotates, so two visits never match.
  const mix = (l: string[], salt: number) => salt === 1 ? pick(l, seed) : pick(l, Math.imul((seed + salt * 131) ^ ((seed + salt * 131) >>> 7), 2654435761) >>> 13);
  const opener = mix({
    late: [`Still up, ${n}?`, `Night owl ${n}.`, `Psst, ${n}.`, `It's late, ${n}.`, `Hey ${n}, the moon called.`],
    morning: [`Morning, ${n}!`, `Rise and shine, ${n}.`, `Fresh day, ${n}.`, `Hey ${n}, good start?`, `Top of the morning, ${n}.`],
    afternoon: [`Hey ${n}.`, `Afternoon check, ${n}.`, `Halfway through, ${n}.`, `Quick one, ${n}.`, `How's the day, ${n}?`],
    evening: [`Evening, ${n}.`, `Winding down, ${n}?`, `Hey ${n}, nearly there.`, `Golden hour, ${n}.`, `So, ${n}...`],
    night: [`Night check, ${n}.`, `Before bed, ${n}:`, `Day's almost done, ${n}.`, `Hey ${n}, last look.`, `Alright, ${n}.`],
  }[part], 1);
  const r = used / Math.max(1, limit);
  const late = part === 'evening' || part === 'night';
  const state =
    r >= 1 ? mix([`That's the limit: ${time(used)}. Phone down, chin up.`, `You've hit ${time(limit)}. I've got the apps, you go live.`, `Time's up for today. Tomorrow we go again.`, `${time(used)} done. That's enough scrolling for one day.`], 2)
    : r >= 0.8 ? mix([`Only ${time(left)} left. Don't ruin it now!`, `You're at ${time(used)} of ${time(limit)}. So close to the edge.`, `${time(left)} to go. Put it down while you're winning.`, `Careful! ${time(left)} stands between you and a lockout.`, `Almost at your limit. Save those last ${time(left)} for something that matters.`], 3)
    : r >= 0.5 ? mix([`${time(used)} gone, ${time(left)} left. Spend it wisely.`, `Past halfway at ${time(used)}. Ease off a little.`, `You still have ${time(left)}. Make it count.`, `${time(used)} so far. Steady does it.`], 4)
    : late ? mix([`Only ${time(used)} all day. Take a bow!`, `Just ${time(used)} today. That's a serious win.`, `${time(used)} for the whole day? Look at you.`, `You kept it to ${time(used)}. Proud of you.`], 5)
    : mix([`Only ${time(used)} so far. That looks good on you.`, `Just ${time(used)} used. Lovely pace.`, `${time(used)} in. You're cruising.`, `A light ${time(used)} so far. Keep it up.`], 6);
  const extra: string[] = [];
  if (d.yesterday !== undefined && d.yesterday > 0) {
    if (used > d.yesterday) extra.push(`Heads up: you've already passed yesterday's ${time(d.yesterday)}.`);
    else if (late) extra.push(`That's ${time(d.yesterday - used)} better than yesterday.`);
    else extra.push(`Yesterday ended at ${time(d.yesterday)}. Think you can beat it?`);
  }
  if (d.lastWeek !== undefined && d.lastWeek > 0) {
    if (used > d.lastWeek) extra.push(`You're above your recent daily average of ${time(d.lastWeek)}.`);
    else if (late) extra.push(`Today beats your recent average by ${time(d.lastWeek - used)}.`);
    else extra.push(`Your recent daily average is ${time(d.lastWeek)}. Stay under it.`);
  }
  if (d.top) extra.push(mix([`${d.top} is taking the most today.`, `Keep an eye on ${d.top}.`, `${d.top} is your biggest pull right now.`], 7));
  if (d.streak > 1) extra.push(mix([`${d.streak}-day streak on the line.`, `${d.streak} good days in a row. Protect them.`], 8));
  for (const g of d.goals || []) extra.push(mix([`Remember why: ${g.toLowerCase()}.`, `${g} is waiting for you.`, `Trade one scroll for some ${g.toLowerCase()}.`], 9 + g.length));
  extra.push(mix(['Small choices, big days.', 'Your future self says thanks.', 'Look up, the world is nice.', 'One less scroll, one more moment.', 'You run the phone, not the other way round.'], 10));
  const past = about === 'week' && extra.length > 1;
  return past ? `${opener} ${mix(extra, 11)} ${state}` : `${opener} ${state} ${mix(extra, 12)}`;
}
