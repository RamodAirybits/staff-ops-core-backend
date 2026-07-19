import { dbPool } from "../src/config/database";

const updates = [
  { "name": "Alagiyadura Lakindu Ranod Fernando", "initials": "A.L. Ranod Fernando", "nickname": "LAKINDU" },
  { "name": "Anjali Thiwarna Ukwatta", "initials": "A.T. Ukwatta", "nickname": "ANJALEE" },
  { "name": "Aththanayaka Mudiyanselage Viraj Theekshana Malith Aththanayaka", "initials": "A.M. Viraj Theekshana Malith Aththanayaka", "nickname": "VIRAJ" },
  { "name": "Bandaranayaka Mudiyanselage Dilusha Lakshan", "initials": "B.M. Dilusha Lakshan", "nickname": "DILUSHA" },
  { "name": "Don Thuhitha Denuwan Jayasingha", "initials": "D.T. Denuwan Jayasingha", "nickname": "THUHITHA" },
  { "name": "Hasaranga Ranshan Gurusingha", "initials": "H.R. Gurusingha", "nickname": "HASARANGA" },
  { "name": "I.H.Dinuth Theminda Jayasiri", "initials": "I.T. Jayasiri", "nickname": "DINUTH" },
  { "name": "Imiya Hamillage Lathika Dilshan Gunarathna", "initials": "I.H. Lathika Dilshan Gunarathna", "nickname": "LATHIKA" },
  { "name": "Kulasangaran Shem", "initials": "Kulasangaran Shem", "nickname": "SHEM" },
  { "name": "Kushan Chameera Mummullage", "initials": "K.C. Mummullage", "nickname": "KUSHAN" },
  { "name": "Malapalandage Benusha Wishmitha Peris", "initials": "M.B. Wishmitha Peris", "nickname": "BENUSHA" },
  { "name": "Muthukuda Wijesinghe Arachchige Sameera Madusanka Thilina Ruwan", "initials": "M.W. Arachchige Sameera Madusanka Thilina Ruwan", "nickname": "THILINA" },
  { "name": "Rathnayaka Mudiyanselage Ushan Madusanka Bandara", "initials": "R.M. Ushan Madusanka Bandara", "nickname": "USHAN" },
  { "name": "Rathnayakalage Naduni Hansamali", "initials": "R.N. Hansamali", "nickname": "NADUNI" },
  { "name": "Rodrogo Appuhamilage Sigith Pansilu", "initials": "R.A. Sigith Pansilu", "nickname": "PANSILU" },
  { "name": "Samaraweera Arachchige Avishka Ashen Perera", "initials": "S.A. Avishka Ashen Perera", "nickname": "AVISHKA" },
  { "name": "Velgamage Don Shalidu Prabodha Nithijaya", "initials": "V.D. Shalidu Prabodha Nithijaya", "nickname": "SHALIDU" },
  { "name": "Walimuni Milini Priyashani Fonseka", "initials": "W.M. Priyashani Fonseka", "nickname": "MILINI" },
  { "name": "Walimunige Wenura Akarshan Mendis", "initials": "W.W. Akarshan Mendis", "nickname": "WENURA" },
  { "name": "Wijamunige Ruwan Janaka", "initials": "W.R. Janaka", "nickname": "RUWAN" },
  { "name": "Abeykoon Bandaralage Umesh Dilhara Bogoda", "initials": "A.B. Umesh Dilhara Bogoda", "nickname": "UMESH" },
  { "name": "Akindu Nirmal Rathnayake", "initials": "A.N. Rathnayake", "nickname": "NIRMAL" },
  { "name": "Akmimana Hettiarachchige Samith Madhushanka", "initials": "A.H. Samith Madhushanka", "nickname": "SAMITH" },
  { "name": "Amal Krishantha Miranda", "initials": "A.K. Miranda", "nickname": "AMAL" },
  { "name": "Bebilawatte Gedara Jayathilaka", "initials": "B.G. Jayathilaka", "nickname": "JAYATHILAKA" },
  { "name": "Chanaka Roshan Gallage", "initials": "C.R. Gallage", "nickname": "CHANAKA" },
  { "name": "Diyawadanage Ramod Prabashwara", "initials": "D.R. Prabashwara", "nickname": "RAMOD" },
  { "name": "Hapu Arachchige Dilip Prasanna Priya jayawardana", "initials": "H.A. Dilip Prasanna Priya jayawardana", "nickname": "DILIP" },
  { "name": "Henadeera Arachchige Ishantha Pasindu Sandaruwan Henadeera", "initials": "H.A. Ishantha Pasindu Sandaruwan Henadeera", "nickname": "PASINDU" },
  { "name": "Hettige Don Sahan Kaveeshwara Samaranayake", "initials": "H.D. Sahan Kaveeshwara Samaranayake", "nickname": "SAHAN" },
  { "name": "Indran Arish Nimrod Lakshan", "initials": "I.A. Nimrod Lakshan", "nickname": "ARISH" },
  { "name": "Jayamuni Thewani Ranadi Silva", "initials": "J.I. Ranadi Silva", "nickname": "RANADI" },
  { "name": "Jayaweera Arachchige Shriyantha Jayaweera", "initials": "J.A. Shriyantha Jayaweera", "nickname": "SHRIYANTHA" },
  { "name": "Kalubowilage Jude Sulalith Kingsly Perera", "initials": "K.J. Sulalith Kingsly Perera", "nickname": "KINGSLY" },
  { "name": "Karunasingha Arachchige Sewmini Dinethri Thilakasiri", "initials": "K.A. Sewmini Dinethri Thilakasiri", "nickname": "DINETHRI" },
  { "name": "Kasun Rajapaksha", "initials": "Kasun Rajapaksha", "nickname": "KASUN" },
  { "name": "Madawala Hangiri Gedara Lahiru Srimal Chathuranga Senevirathne", "initials": "M.H. Gedara Lahiru Srimal Chathuranga Senevirathne", "nickname": "LAHIRU SRIMAL" },
  { "name": "Mathara Arachchige Priyantha Pushpa Kumara", "initials": "M.A. Priyantha Pushpa Kumara", "nickname": "PRIYANTHA" },
  { "name": "Mohomed Idris Dole", "initials": "M.I. Dole", "nickname": "MOHOMED" },
  { "name": "Mukundadura Ranjith Soyza", "initials": "M.R. Soyza", "nickname": "RANJITH" },
  { "name": "Nishadi Perera", "initials": "Nishadi Perera", "nickname": "NISHADI" },
  { "name": "Paskuwal Wasanthalage Damitha Madubhashani Kumari", "initials": "P.W. Damitha Madubhashani Kumari", "nickname": "DAMITHA" },
  { "name": "Rajakaruna Mudiyanselage Ishini Amanda Rajakaruna", "initials": "R.M. Ishini Amanda Rajakaruna", "nickname": "AMANDA" },
  { "name": "Rajapakshage Lahiru Sandaruwan Rajapaksha", "initials": "R.L. Sandaruwan Rajapaksha", "nickname": "LAHIRU SANDARUWAN" },
  { "name": "Rajapakshage Madhusha Dilshan Rajapaksha", "initials": "R.M. Dilshan Rajapaksha", "nickname": "MADHUSHA" },
  { "name": "Sarath Kumara", "initials": "Sarath Kumara", "nickname": "KUMARA" },
  { "name": "Senadheerage Thilak Premalal Senadheera", "initials": "S.T. Premalal Senadheera", "nickname": "THILAK" },
  { "name": "Sumal Sudarshana Luwishewa", "initials": "S.S. Luwishewa", "nickname": "SUMAL" },
  { "name": "Udawaththage Sanjeewa Jayalath Kumara", "initials": "U.S. Jayalath Kumara", "nickname": "SANJEEWA" },
  { "name": "W.M.R Sampath Wijesundara", "initials": "W.S. Wijesundara", "nickname": "SAMPATH" },
  { "name": "Etheegiya Isuru Sampath Silva", "initials": "E.I. Sampath Silva", "nickname": "ISURU" },
  { "name": "Ganeshan Greshan", "initials": "Ganeshan Greshan", "nickname": "GRESHAN" },
  { "name": "Kakunugodage Sithara Madusanka", "initials": "K.S. Madusanka", "nickname": "SITHARA" },
  { "name": "Kaluthara Koralage Dilan Darshana Brito Adikaram Appuhami", "initials": "K.K. Dilan Darshana Brito Adikaram Appuhami", "nickname": "DILAN" },
  { "name": "Kudamaduwage Manoj Lasith Kumara Fernando", "initials": "K.M. Lasith Kumara Fernando", "nickname": "MANOJ" },
  { "name": "Mallawage Thusitha Dilshan Perera", "initials": "M.T. Dilshan Perera", "nickname": "THUSITHA" },
  { "name": "Sithira Jithmal Heenatigala", "initials": "S.J. Heenatigala", "nickname": "SITHIRA" },
  { "name": "Kuruppu Arachchige Srika Manori Perera", "initials": "K.A. Srika Manori Perera", "nickname": "MANORI" },
  { "name": "Mahannakkara Mohotti Arachchilage Gihan Sachira Perera", "initials": "M.M. Arachchilage Gihan Sachira Perera", "nickname": "SACHIRA" },
  { "name": "Sri Anura Lal Rebeira", "initials": "S.A. Lal Rebeira", "nickname": "ANURA" },
  { "name": "Thiramunige Diluga", "initials": "Thiramunige Diluga", "nickname": "DILUGA" }
];

async function run() {
  console.log(`Starting to update ${updates.length} employee records...`);
  
  // Fetch all employees
  const [employees] = await dbPool.query('SELECT id, name FROM employees');
  const employeeList = employees as { id: string, name: string }[];
  
  let count = 0;
  for (const emp of updates) {
    // Remove all whitespace from both the target name and the database names for matching
    const normalizedTargetName = emp.name.replace(/\s+/g, '').toLowerCase();
    const matchedEmployee = employeeList.find(dbEmp => 
      dbEmp.name && dbEmp.name.replace(/\s+/g, '').toLowerCase() === normalizedTargetName
    );

    if (matchedEmployee) {
      const [result] = await dbPool.query(
        `UPDATE employees SET name_with_initials = ?, nickname = ? WHERE id = ?`,
        [emp.initials, emp.nickname, matchedEmployee.id]
      );
      if ((result as any).affectedRows > 0) {
        count += (result as any).affectedRows;
      }
    } else {
      console.log(`Warning: Could not find employee matching name "${emp.name}"`);
    }
  }
  console.log(`Finished updating ${count} employee records.`);
  process.exit(0);
}

run().catch(console.error);
