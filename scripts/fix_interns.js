const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'flint_hr',
  });

  try {
    // Check which employees to update
    const [rows] = await connection.execute(`SELECT id, joined_date, email, employee_type FROM employees WHERE id IN ('eid0049', 'eid0051', 'eid57', 'eid0057', 'EID0049', 'EID0051', 'EID0057', 'EID57')`);
    console.log("Employees found for intern move:", rows);

    for (const emp of rows) {
      if (emp.joined_date) {
        const joined = new Date(emp.joined_date);
        joined.setMonth(joined.getMonth() + 6);
        const endDate = joined.toISOString().split('T')[0];
        
        await connection.execute(
          `UPDATE employees SET employee_type = 'Intern', intern_period_months = 6, intern_end_date = ? WHERE id = ?`,
          [endDate, emp.id]
        );
        console.log(`Moved ${emp.id} to Intern with end date ${endDate}`);
      }
    }

    // Change EID to TID for all Interns
    const [interns] = await connection.execute(`SELECT id FROM employees WHERE employee_type = 'Intern' AND (id LIKE 'EID%' OR id LIKE 'eid%')`);
    console.log("Interns that need ID prefix change:", interns.map(i => i.id));

    for (const intern of interns) {
      let newId = intern.id;
      if (newId.startsWith('EID')) newId = newId.replace('EID', 'TID');
      else if (newId.startsWith('eid')) newId = newId.replace('eid', 'tid');
      
      try {
        await connection.execute(`UPDATE employees SET id = ? WHERE id = ?`, [newId, intern.id]);
        console.log(`Successfully renamed ${intern.id} to ${newId}`);
      } catch (err) {
        console.error(`Failed to update ID for ${intern.id}:`, err.message);
      }
    }

  } catch (err) {
    console.error(err);
  } finally {
    await connection.end();
  }
}

run();
