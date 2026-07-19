import { dbPool } from './src/config/database';

async function test() {
  const [rows] = await dbPool.query(`
    SELECT 
      c.employee_id,
      DATE(c.check_time) as record_date,
      MIN(CASE WHEN TIME(c.check_time) < '13:30:00' THEN TIME(c.check_time) END) as first_punch,
      MAX(CASE WHEN TIME(c.check_time) >= '13:30:00' THEN TIME(c.check_time) END) as last_punch,
      MIN(TIME(c.check_time)) as raw_first,
      MAX(TIME(c.check_time)) as raw_last
    FROM checkinout c
    GROUP BY c.employee_id, DATE(c.check_time)
    LIMIT 5
  `);
  console.log("TEST RESULTS:", rows);
  process.exit(0);
}
test();
