const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const digits = ones.slice(0, 10).join('|');
const underHundred = `(?:${ones.join('|')}|(?:${tens.join('|')})(?: (?:${ones.slice(1, 10).join('|')}))?)`;
const spokenInteger = `(?:(?:${ones.slice(1, 10).join('|')}) hundred(?: (?:and )?${underHundred})?|${underHundred})`;
const wholeAmount = `(?:\\d+|${spokenInteger})`;
const halfAmount = '(?:(?:a |one )?half|1/2|½)';
const halfSuffix = ' (?:(?:and )?(?:a |one )?half|(?:and )?1/2)| ?½';
const halfOnly = new RegExp(`^${halfAmount}$`);
const halfEnding = new RegExp(`(?:${halfSuffix})$`);
const amount = `(${wholeAmount}(?: point (?:\\d|${digits})|${halfSuffix})|\\d+(?:\\.\\d+)?|${spokenInteger}|${halfAmount})`;
const quantities = [
  ['kg', 'weight', '(?:kg|kgs|kilos?|kilograms?)'],
  ['reps', '(?:reps|repetitions)', '(?:reps?|repetitions?)'],
  ['seconds', 'duration', '(?:seconds?|secs?)'],
].map(([key, name, unit]) => {
  const edit = key === 'reps' ? '(?:set|change)' : 'set';
  return {
    key,
    pattern: new RegExp(`^(?:(?:${edit} (?:the )?)?${name} (?:to )?${amount}(?: ?${unit})?|${amount} ?${unit})(?= |$)`),
  };
});

function readAmount(value) {
  if (halfOnly.test(value)) return .5;
  const whole = value.replace(halfEnding, '');
  if (whole !== value) return readAmount(whole) + .5;
  const [integer, decimal] = value.split(' point ');
  const fraction = decimal === undefined ? 0 : (ones.includes(decimal) ? ones.indexOf(decimal) : Number(decimal)) / 10;
  if (/^\d/.test(integer)) return Number(integer) + fraction;
  let total = 0;
  for (const word of integer.split(' ')) {
    if (word === 'hundred') total *= 100;
    else if (word !== 'and') total += ones.includes(word) ? ones.indexOf(word) : (tens.indexOf(word) + 2) * 10;
  }
  return total + fraction;
}

export function parseWorkoutCommand(transcript) {
  if (transcript.length > 150) return null;
  let phrase = transcript.toLowerCase().trim().replace(/(?<=[a-z])-(?=[a-z])/g, ' ')
    .replace(/,(?=\s|[a-z])/g, ' ').replace(/[.!?]$/, '').replace(/\s+/g, ' ').trim()
    .replace(/\bhalf a (?=kilos?\b|kilograms?\b)/g, 'half ');
  if (/^(?:complete|completed|completing)$/.test(phrase)) return { complete: true };
  const completion = /^(?:(?:complete|completed|finish|end|log) (?:(?:the|this) )?set|set complete)(?: |$)/.exec(phrase);
  const command = { complete: Boolean(completion) };
  if (completion) {
    phrase = phrase.slice(completion[0].length).replace(/^with /, '');
    if (!phrase) return command;
  }
  if (!phrase) return null;
  while (phrase) {
    let matched = false;
    for (const { key, pattern } of quantities) {
      const match = pattern.exec(phrase);
      if (!match) continue;
      if (key in command || ((key === 'reps' || key === 'seconds') && ('reps' in command || 'seconds' in command))) return null;
      command[key] = readAmount(match[1] ?? match[2]);
      phrase = phrase.slice(match[0].length).trim().replace(/^(?:at|and) /, '');
      matched = true;
      break;
    }
    if (!matched) return null;
  }
  return command;
}

export function resolveWorkoutCommand([transcript = '', ...alternatives], timed) {
  const primary = parseWorkoutCommand(transcript);
  if (primary || timed) return primary;
  for (const alternative of alternatives) {
    const command = parseWorkoutCommand(alternative);
    if (command && !command.complete && command.kg === undefined &&
        Number.isInteger(command.reps) && command.reps >= 1 && command.reps <= 100) return command;
  }
  return null;
}

export function workoutSetCue(next, exercise) {
  const cues = [];
  if (exercise) cues.push('Next exercise: ' + exercise.name + '. Target muscle group: ' + exercise.muscle + '.');
  if (next.set === next.sets) cues.push('This is your last set for this exercise.');
  return cues.join(' ');
}
