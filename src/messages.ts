// Plan and rules: BUILD_PLAN.md at the repository root. Read it before changing this file.
/** Everything Momi says, built from what the person told us and what their phone shows. */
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
    case 'country': return hello(a) ? `${hello(a)}, ${n}! ${v} has too much going on to be scrolling past it.` : say(`${v}! I bet you've got better things to do there than scroll, ${n}.`, `Greetings to ${v}, ${n}. Let's get you out into it.`);
    case 'occupation': return v === 'Student' ? `A student${age ? ` at ${age}` : ''}! Focus is your superpower, ${n}. Let's guard it.` : v === 'Working' ? `Work already takes your best hours, ${n}. Your phone doesn't get the rest.` : v === 'Self-employed' ? `Your time is literally your money, ${n}. Let's protect it.` : v === 'At home' ? `Home days can blur into scrolling, ${n}. We'll give them some shape.` : `Whatever you're up to, ${n}, scrolling shouldn't eat it.`;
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

/** The big number after the questions. */
export function shock(a: Answers) {
  const n = String(a.name || 'friend').trim();
  const h = Number(a.hours || 4), age = Number(a.age || 25);
  const days = Math.round((h * 365) / 24);
  const years = Math.round((h / 24) * Math.max(1, 80 - age));
  return years >= 2
    ? { hello: `Holy moly, ${n}! At this pace that's`, number: `${years}`, unit: 'YEARS', line: `Yes, ${years} years of your life scrolling on your phone.` }
    : { hello: `Hold on, ${n}. Every single year that's`, number: `${days}`, unit: 'DAYS', line: `${days} whole days a year scrolling on your phone.` };
}

export type Numbers = { name: string; used: number; limit: number; yesterday?: number; lastWeek?: number; top?: string; streak: number; hour: number };

/** A line about today that fits the hour, the limit and what came before. */
export function coach(d: Numbers, seed: number, about: 'today' | 'week' = 'today'): string {
  const n = d.name || 'friend';
  const { used, limit, hour } = d;
  const left = Math.max(0, limit - used);
  const part = hour < 5 ? 'late' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'night';
  const mix = (l: string[], salt: number) => pick(l, Math.imul((seed + salt * 131) ^ ((seed + salt * 131) >>> 7), 2654435761) >>> 13);
  const app = d.top || 'those apps';
  const u = time(used), l = time(left);
  const r = used / Math.max(1, limit);
  let lines: string[];
  if (r >= 1) lines = [`${n}, that's your ${time(limit)}. ${app} can wait till tomorrow.`, `You're done for today, ${n}. ${app} had enough of you.`, `${u} today, ${n}. Phone down, you've had your share.`];
  else if (r >= 0.8) lines = [`${n}, only ${l} left. Don't blow it on ${app} now.`, `So close, ${n}! ${l} stands between you and a lockout.`, `Easy, ${n}. ${u} gone and just ${l} to spare.`];
  else if (part === 'late') lines = [`${n}, it's past midnight and you're on your phone. Sleep!`, `New day, same phone, ${n}? ${u} already. Go to bed.`, `${app} will still be there at sunrise, ${n}. Goodnight.`];
  else if (part === 'night') lines = [`Only ${u} all day, ${n}. Finish strong and sleep on it.`, `${n}, it's bedtime territory. ${u} today is a good place to stop.`, `Nice day, ${n}: ${u}. Don't let ${app} steal your sleep.`];
  else if (part === 'morning' && r < 0.5) lines = [`Morning, ${n}! ${u} so far. Keep ${app} off your breakfast.`, `${n}, ${u} this morning. That looks good on you.`, `Good start, ${n}: just ${u}. The day is yours.`];
  else if (r >= 0.5) lines = [`${n}, you're past halfway with ${l} left.`, `${u} in, ${n}. Go easy on ${app} this ${part}.`, `Still ${l} in the tank, ${n}. Spend it wisely.`];
  else lines = [`${n}, just ${u} this ${part}. Look at you!`, `Only ${u} so far, ${n}. ${app} must be missing you.`, `Smooth ${part}, ${n}: ${u} used.`];
  const extra: string[] = [];
  const over = part === 'night';
  if (d.yesterday) extra.push(used > d.yesterday ? `That's already more than yesterday's ${time(d.yesterday)}.` : over ? `${time(d.yesterday - used)} better than yesterday.` : `Yesterday ended at ${time(d.yesterday)}.`);
  if (d.lastWeek) extra.push(used > d.lastWeek ? `You're over your usual ${time(d.lastWeek)}.` : over ? `${time(d.lastWeek - used)} under your usual day.` : `Your usual day is ${time(d.lastWeek)}.`);
  if (d.streak > 1) extra.push(`${d.streak}-day streak on the line.`);
  const first = mix(lines, about === 'week' ? 5 : 1);
  if (!extra.length) return first;
  return about === 'week' ? mix(extra, 3) + ' ' + first : `${first} ${mix(extra, 2)}`;
}

/** A line about one app only, for its own page. It never mentions any other app. */
export function appLine(d: { name: string; app: string; used: number; limit: number; yesterday?: number; average?: number; hour: number }, seed: number): string {
  const n = d.name || 'friend', a = d.app;
  const u = time(d.used), left = time(Math.max(0, d.limit - d.used));
  const late = d.hour >= 21 || d.hour < 5;
  const thing = /tiktok/i.test(a) ? 'one more video' : /instagram/i.test(a) ? 'one more reel' : /youtube/i.test(a) ? 'one more episode' : /whatsapp|telegram|message/i.test(a) ? 'one more chat' : 'one more scroll';
  const lines = d.used >= d.limit ? [`${n}, ${a} is done for today at ${u}.`, `That's your ${a} limit, ${n}. No ${thing}.`, `${u} on ${a}, ${n}. It gets no more of you today.`]
    : d.used >= d.limit * 0.8 ? [`Only ${left} of ${a} left, ${n}. Choose it wisely.`, `${n}, that "${thing}" could end it: ${left} to go.`, `So close on ${a}, ${n}. ${left} is all that's left.`]
    : d.used === 0 ? [`No ${a} yet today, ${n}. Beautiful.`, `${a} hasn't had a minute of you today, ${n}.`, `Zero on ${a}, ${n}. Long may it last.`]
    : late ? [`${u} of ${a} today, ${n}. Skip the ${thing} and sleep.`, `${n}, ${a} got ${u}. Call it a night.`, `Bed beats ${thing}, ${n}. ${a} is at ${u}.`]
    : [`${u} on ${a} so far, ${n}. ${left} still in hand.`, `${a} has had ${u} of your day, ${n}.`, `${n}, ${u} of ${a}. Is the ${thing} worth it?`];
  const extra: string[] = [];
  if (d.yesterday) extra.push(d.used > d.yesterday ? `That's past yesterday's ${time(d.yesterday)}.` : late ? `${time(d.yesterday - d.used)} less than yesterday.` : `Yesterday it got ${time(d.yesterday)}.`);
  if (d.average) extra.push(d.used > d.average ? `You usually give it ${time(d.average)}.` : late ? `That's under your usual ${time(d.average)}.` : `Your usual is ${time(d.average)} a day.`);
  return pick(lines, seed) + (extra.length ? ` ${pick(extra, seed >> 1)}` : '');
}

/** Short facts for the top of the home screen, only ones the numbers really support. */
export function homeStats(d: Numbers & { saved: number; under: number; days: number }): string[] {
  const out: string[] = [];
  if (d.saved >= 30) out.push(`You've won back ${time(d.saved)} this week. 🏆`);
  if (d.streak > 0) out.push(d.streak === 1 ? 'Day one of your streak is in. Make it two. 🔥' : `${d.streak} days in a row. Don't drop it now. 🔥`);
  if (d.yesterday && d.used < d.yesterday) out.push(`${time(d.yesterday - d.used)} under yesterday so far.`);
  if (d.lastWeek && d.used < d.lastWeek) out.push(`Your usual day is ${time(d.lastWeek)}. Today: ${time(d.used)}.`);
  if (d.top && d.used > 0) out.push(`${d.top} is getting most of you today.`);
  if (d.days > 2) out.push(`${d.under} of your last ${d.days} days stayed under the limit.`);
  return out;
}
