// Regenerates src/lib/database.types.ts from your Supabase project.
// First run once: npx supabase login
// Then:          npm run db:types
import { readFileSync, writeFileSync } from 'node:fs'
import { execSync } from 'node:child_process'

const env = readFileSync(new URL('../.env', import.meta.url), 'utf8')
const url = env.match(/^VITE_SUPABASE_URL=(.*)$/m)?.[1]?.trim()
const ref = url?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1]
if (!ref) {
  console.error('Could not read the project ref from VITE_SUPABASE_URL in .env')
  process.exit(1)
}

const types = execSync(`npx --yes supabase gen types typescript --project-id ${ref} --schema public`, {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
})
writeFileSync(new URL('../src/lib/database.types.ts', import.meta.url), types)
console.log('Wrote src/lib/database.types.ts')
