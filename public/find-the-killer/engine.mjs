// Eight invitations per household, with no two guests sharing a full name.
const given = `
Ada Agnes Alice Alma Amelia Annabel Arabella Audrey
Beatrice Bess Blanche Caroline Cecilia Celia Clara Cora
Daphne Diana Dora Edith Eleanor Eliza Ellen Elsie
Emily Emma Esther Eva Evelyn Florence Frances Grace
Harriet Helen Henrietta Ida Irene Isabel Jane Josephine
Julia Kate Laura Lillian Louisa Lucy Lydia Mabel
Margaret Marian Mary Matilda Maud Mildred Minnie Nora
Olive Pearl Rose Ruth Sybil Vera Violet Winifred
Albert Alfred Ambrose Andrew Archibald Arthur Augustus Basil
Benjamin Bernard Cecil Charles Chester Christopher Clarence Colin
Daniel David Douglas Edmund Edward Edgar Edwin Ernest
Eugene Felix Francis Frederick George Gilbert Harold Henry
Herbert Hugh Isaac James John Julian Laurence Leo
Leonard Lewis Lionel Louis Martin Matthew Nathan Oliver
Oscar Owen Percy Philip Ralph Reginald Robert Roland
Samuel Simon Theodore Thomas Victor Walter Wilfred William
`.trim().split(/\s+/)

const family = `
Abbott Adler Alden Archer Arnold Ashton Atwood Avery
Bailey Baker Ballard Banks Barker Bell Bennett Bishop
Black Blake Bower Boyd Briggs Brooks Browne Burton
Carey Carter Clarke Clay Cole Collins Cooper Crane
Cross Crowe Dale Dalton Davies Dawson Dean Drake
Dunn Ellis Evans Finch Fisher Flynn Ford Foster
Fox Fraser Frost Gibson Grant Gray Green Griffin
Hall Hardy Harris Hart Hayes Hill Holmes Hood
Howard Hunter Jarvis Keane King Knight Lane Lawrence
Lee Lester Lloyd Long Lowe Marsh Mason Miller
Mills Moore Morgan Morris Nash North Page Palmer
Parker Payne Perry Pierce Porter Price Quinn Reed
Reeves Reid Rhodes Riley Rook Ross Rowe Russell
Scott Shaw Sharp Smith Stone Taylor Turner Vale
Ward Warren Watson Webb Wells West White Wilde
Williams Wilson Wood Wright Wyatt York Young Yates
`.trim().split(/\s+/)

const register = given.flatMap((first, row) =>
  Array.from({length: 8}, (_, col) =>
    first + ' ' + family[(row * 53 + col * 37) % family.length]
  )
).sort()

function read(name) {
  const [first = '', last = ''] = String(name ?? '').toUpperCase().trim().split(/\s+/)
  const all = first + last
  return {first, last, all}
}

const count = (word, letters) => [...word].filter(letter => letters.includes(letter)).length

// Each observation has its own wording for either possible reading of the evidence.
const firstOnly = true
const evidence = [
  [
    ({first}) => first.length === 5,
    'The killer’s first name has exactly five letters.',
    'The killer’s first name has any length except five letters.',
    'Count the letters before the space. Clara has five, Charles has seven.', firstOnly
  ],
  [
    ({last}) => last.length >= 6,
    'The surname filled at least six boxes on the invitation.',
    'The surname took five boxes or fewer on the invitation.',
    'Allow one box per letter of the last name.'
  ],
  [
    ({all}) => all.includes('E'),
    'An E survived on the scorched signature.',
    'The killer signed without using a single E.',
    'Look for E anywhere in either name.'
  ],
  [
    ({first, last}) => first[0] < last[0],
    'The killer’s first initial comes before the second in the alphabet.',
    'The killer’s initials run backwards or match.',
    'Read the initials in order. A. B. runs forwards, B. A. backwards.'
  ],
  [
    ({first, last}) => [...first].some(c => last.includes(c)),
    'At least one letter appears in both names.',
    'The first name and surname have no letters in common.',
    'Compare each letter of the first name with the entire surname.'
  ],
  [
    ({all}) => all.length % 2 === 0,
    'The signature splits neatly into pairs of letters.',
    'Pair up the letters of the signature. One is left over.',
    'Count all the letters, ignoring the space. Can you divide them into pairs?'
  ],
  [
    ({first}) => /[AEIOU]$/.test(first),
    'The first name ends in a vowel.',
    'The first name ends in a consonant.',
    'Only A, E, I, O and U count as vowels in this case.', firstOnly
  ],
  [
    ({all}) => count(all, 'AEIOU') >= 4,
    'At least four vowels came through on the blotter.',
    'Fewer than four vowels came through on the blotter.',
    'Count every A, E, I, O and U in the full name, including repeats.'
  ],
  [
    ({all}) => count(all, 'IVXLCDM') % 2 === 1,
    'The clockmaker circled an odd number of Roman numeral letters.',
    'The clockmaker circled an even number of Roman numeral letters.',
    'Count every I, V, X, L, C, D and M in the full name. Zero is even.'
  ],
  [
    ({first, last}) => /(.)\1/.test(first) || /(.)\1/.test(last),
    'The pen stuttered. Two identical letters sit side by side in one name.',
    'Neither name contains the same letter twice in a row.',
    'Think of the two Ls in Bell. A pair across the space does not count.'
  ],
  [
    ({first}) => new Set(first).size < first.length,
    'A typewriter key struck at least twice in the first name.',
    'Each letter in the first name was typed with a different key.',
    'Look for a repeated letter anywhere in the first name, as in Ada.', firstOnly
  ],
  [
    ({all}) => count(all, 'ASHFORD') >= 4,
    'At least four letters in the full name belong to ASHFORD. Count repeats.',
    'Fewer than four letters in the full name belong to ASHFORD. Count repeats.',
    'Count every A, S, H, F, O, R and D in the full name, even repeated ones.'
  ],
  [
    ({first, last}) => first.length > last.length,
    'The first name takes more letters than the surname.',
    'The surname is at least as long as the first name.',
    'Compare letter counts. Equal lengths count as “at least as long”.'
  ],
  [
    ({all}) => /[JQXYZKW]/.test(all),
    'The printer used at least one of J, K, Q, W, X, Y or Z.',
    'The printer left J, K, Q, W, X, Y and Z untouched.',
    'Check both names for any of those seven letters.'
  ],
  [
    ({all}) => /[N-Z]$/.test(all),
    'The surname’s last letter falls in the second half of the alphabet.',
    'The surname’s last letter falls in the first half of the alphabet.',
    'Read the last letter of the surname. A to M is the first half, N to Z the second.'
  ],
  [
    ({all}) => /[AEIOU]{2}/.test(all),
    'Two vowels touch in the signature once the space is removed.',
    'No two vowels touch in the signature, even with the space removed.',
    'Join the names together, then look for consecutive letters from A, E, I, O and U.'
  ],
  [
    ({all}) => count(all, 'ADOPQR') % 2 === 0,
    'In block capitals, the signature encloses an even number of loops.',
    'In block capitals, the signature encloses an odd number of loops.',
    'A, D, O, P, Q and R have one hole each. B has two. Count repeats. Zero is even.'
  ],
  [
    ({all}) => /[NEWS]/.test(all),
    'At least one compass initial appears in the name.',
    'The name avoids all four compass initials.',
    'Scan both names for N, E, W or S.'
  ],
  [
    ({first, last}) => first.at(-1) < last.at(-1),
    'The final letters of the two names run forwards through the alphabet.',
    'The two names’ last letters run backwards in the alphabet or match.',
    'Compare the ends of the two names. In Ada Bell, A comes before L.'
  ],
  [
    ({all}) => count(all, 'AEIOU') % 2 === 0,
    'The choir can sing the vowels in pairs.',
    'Pair up all the vowels and one sings alone.',
    'Count every A, E, I, O and U. Even counts pair up perfectly.'
  ]
]

const guests = register.map(name => {
  const parts = read(name)
  return {name, parts, marks: evidence.map(([check]) => check(parts))}
})

const endings = [
  'A constable unpicks the lining of the killer’s coat. Out falls Lord Ashford’s new will, leaving everything to the village school. The last line is blank. He died before he could sign it.',
  'The silver watch in the killer’s pocket has stopped at midnight. Inside is a portrait of Lord Ashford’s first wife. Beneath it, a single word scratched into the silver. “Mother.”',
  'The butler opens the piano stool. Beneath the sheet music lie six forged cheques bearing Lord Ashford’s signature. He had arranged to see his banker at nine.',
  'A second key to the east wing turns up in the killer’s boot. Behind the locked door hang the originals of every painting Lord Ashford sold last year.',
  'The hounds lead the inspector to a shallow pit beneath the roses. He lifts out a ledger of gambling debts. Every line bears the killer’s name.'
]

function clue(check, text, hint, firstOnly = false) {
  return {text, hint, firstOnly, test(name) {
    const value = String(name ?? '').trim()
    if (!/^[A-Z]+(?:\s+[A-Z]+)?$/i.test(value)) return false
    const parts = read(value)
    return (firstOnly || !!parts.last) && check(parts)
  }}
}

export function makeCase(number = 1) {
  const index = Number.isSafeInteger(number) && number > 0 ? (number - 1) % guests.length : 0
  // An odd stride visits every guest once before the 1,024-case cycle repeats.
  const culprit = guests[(index * 433 + 590) % guests.length]
  const clues = []
  let pool = guests
  // Aim for these survival rates, reserving one elimination per later clue.
  // The first five observations are suited to opening the case.
  for (const fraction of [.35, .65, .62, .6, .57, .55, .54, .51, .48]) {
    const choices = evidence.map(([check, yes, no, hint, allowFirstOnly], i) => {
      const mark = culprit.marks[i]
      const remaining = pool.filter(g => g.marks[i] === mark)
      const weight = Math.abs(remaining.length / pool.length - fraction)
        + (clues.length < 2 && i > 4 ? 1 : 0)
        - (clues.length === 0 && i === 0 && mark ? 1 : 0)
      return {remaining, weight, rule: clue(p => check(p) === mark, mark ? yes : no, hint, allowFirstOnly)}
    }).filter(({remaining}) => remaining.length < pool.length && remaining.length >= 10 - clues.length)
    choices.sort((a, b) => a.weight - b.weight)
    const next = choices[0]
    if (!next) throw Error('No split for ' + number + ' at ' + clues.length)
    pool = next.remaining
    clues.push(next.rule)
  }
  // Vary the last note between cases, skipping any code with a tie.
  const key = (c = '') => c.charCodeAt(0) - 64
  const initials = p => [key(p.first[0]), key(p.last[0])].join(' and ')
  const sum = word => [...word].reduce((total, letter) => total + key(letter), 0)
  const codes = [
    [p => key(p.first[0]) + key(p.last[0]), 'Add the two initials', 'B and D give 2 + 4 = 6.'],
    [p => key(p.first.at(-1)) + key(p.last.at(-1)), 'Add the last letter of each name', 'For Ada Bell, A and L give 1 + 12 = 13.'],
    [p => key(p.first[1]) + key(p.last[1]), 'Add the second letter of each name', 'In Ada Bell, D and E give 4 + 5 = 9.'],
    [p => key(p.first[1]) + key(p.last[0]), 'Add the first name’s second letter to the surname’s initial', 'In Ada Bell, D and B give 4 + 2 = 6.'],
    [initials, 'Read the two initials', 'For example, 2 and 4 mean the initials B. D.'],
    [p => sum(p.first), 'Add the letters of the first name', 'Ada gives 1 + 4 + 1 = 6.'],
    [p => sum(p.last), 'Add the letters of the surname', 'Bell gives 2 + 5 + 12 + 12 = 31.'],
    [p => sum(p.all), 'Add every letter', 'Count repeated letters each time. Ada gives 1 + 4 + 1 = 6.']
  ]
  for (let offset = 0; offset < codes.length; offset++) {
    const [encode, prompt, example] = codes[(index + offset) % codes.length]
    const code = encode(culprit.parts)
    const matches = p => encode(p) === code
    if (pool.filter(g => matches(g.parts)).length !== 1) continue
    clues.push(clue(matches,
      'Ashford’s last note reads “' + prompt + '. ' + code + '.”',
      'Use A = 1, B = 2, all the way to Z = 26. ' + example))
    return {names: register.slice(), clues, answer: culprit.name, ending: endings[index % endings.length]}
  }
  throw Error('No final for ' + number)
}
