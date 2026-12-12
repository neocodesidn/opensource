import { neon } from '@neondatabase/serverless'
export function connect(url) {
  if (!url) throw Error('DATABASE_URL belum tersedia.')
  const sql = neon(url, { fetchOptions: { cache: 'no-store' } })
  return parameterized(sql)
}
export function parameterized(sql) {
  return (text, values = []) => {
    let index = 0
    const statement = text.replace(/\?/g, () => '$' + ++index)
    if (index !== values.length) throw Error('Parameter SQL tidak sesuai.')
    return sql.query(statement, values)
  }
}
