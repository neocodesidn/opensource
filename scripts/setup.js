import { readFile } from 'node:fs/promises'
import { connect } from '../server/neon.js'
const query = connect(process.env.DATABASE_URL)
const schema = await readFile(new URL('../schema.sql', import.meta.url), 'utf8')
for (const sql of schema.split(';')) if (sql.trim()) await query(sql)
console.log('Skema KodeKita siap.')
