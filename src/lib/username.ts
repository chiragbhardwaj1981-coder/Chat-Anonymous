const adjectives = [
  'Silent',
  'Blue',
  'Bright',
  'Clever',
  'Gentle',
  'Hidden',
  'Quiet',
  'Swift',
] as const

const nouns = [
  'Comet',
  'Fox',
  'Wolf',
  'Panda',
  'River',
  'Orbit',
  'Falcon',
  'Otter',
] as const

export function isValidUsername(username: string) {
  return (
    username.length >= 3 &&
    username.length <= 32 &&
    /^[A-Za-z0-9_]+$/.test(username)
  )
}

export function generateAnonymousUsername() {
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  const number = Math.floor(Math.random() * 100)
  return `${adjective}${noun}${number.toString().padStart(2, '0')}`
}
