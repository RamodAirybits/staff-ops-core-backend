import { dbPool } from "../src/config/database";

const updates = [
  { "name": "Alagiyadura Lakindu Ranod Fernando", "address": "No 281/A, Kiriyadeniya Road, Batuwatta,Ragama" },
  { "name": "Anjali Thiwarna Ukwatta", "address": "No 201/10, Galpoththe Road, Bollatha, Ganemulla" },
  { "name": "Aththanayaka Mudiyanselage Viraj Theekshana Malith Aththanayaka", "address": "No 531/A/1, Thewatta Road, Ragama" },
  { "name": "Bandaranayaka Mudiyanselage Dilusha Lakshan", "address": "" },
  { "name": "Don Thuhitha Denuwan Jayasingha", "address": "" },
  { "name": "Hasaranga Ranshan Gurusingha", "address": "No 217, Hasindu, Poddiwala, mattaka" },
  { "name": "I.H.Dinuth Theminda Jayasiri", "address": "No 70/06/01, Lakeside Watta, Batuwatta, Ragama" },
  { "name": "Imiya Hamillage Lathika Dilshan Gunarathna", "address": "276/10/C,Soisa Niwasa,Thewatte Road,Ragama" },
  { "name": "Kulasangaran Shem", "address": "No 42/2, Paradise, Kuruvita" },
  { "name": "Kushan Chameera Mummullage", "address": "No 52, Abayawewa, Anuradhapura" },
  { "name": "Malapalandage Benusha Wishmitha Peris", "address": "No 736/N Railway Reserve, Police Lane, Ragama" },
  { "name": "Muthukuda Wijesinghe Arachchige Sameera Madusanka Thilina Ruwan", "address": "No 181/A, Asgiri Walpola, Udugampola" },
  { "name": "Rathnayaka Mudiyanselage Ushan Madusanka Bandara", "address": "Kaduruwewa, Ehetuwewa" },
  { "name": "Rathnayakalage Naduni Hansamali", "address": "38/2,Dambulawa,Debahera" },
  { "name": "Rodrogo Appuhamilage Sigith Pansilu", "address": "" },
  { "name": "Samaraweera Arachchige Avishka Ashen Perera", "address": "No 295, Weliketiya, Koholwila Road, Kelaniya" },
  { "name": "Velgamage Don Shalidu Prabodha Nithijaya", "address": "No 27, Magulpokuna, Ragama" },
  { "name": "Walimuni Milini Priyashani Fonseka", "address": "97,Soysa Lane, Thewatta Road,Ragama." },
  { "name": "Walimunige Wenura Akarshan Mendis", "address": "No 145/5, Silumina Mawatha, Ederamulla, Wattala" },
  { "name": "Wijamunige Ruwan Janaka", "address": "No 101/C, Annakkara Watta, Karametiyakrama" },
  { "name": "Abeykoon Bandaralage Umesh Dilhara Bogoda", "address": "No 34, Udugama,Pelapathwela." },
  { "name": "Akindu Nirmal Rathnayake", "address": "72/4/A, Gamunu Mawatha, Thibbatugoda, Ganemulla" },
  { "name": "Akmimana Hettiarachchige Samith Madhushanka", "address": "\" Supipi\"Jamburegoda,Weligama." },
  { "name": "Amal Krishantha Miranda", "address": "No:161/14/2,Podi Wikubura,Ragama." },
  { "name": "Bebilawatte Gedara Jayathilaka", "address": "52,Habaralawewa,Ragama." },
  { "name": "Chanaka Roshan Gallage", "address": "No 750,Isuru Uyana,Galewela" },
  { "name": "Diyawadanage Ramod Prabashwara", "address": "186/1,Kendaliyadda Road,Ragama" },
  { "name": "Hapu Arachchige Dilip Prasanna Priya jayawardana", "address": "38/8/03,Maheepalagoda,Yakkala" },
  { "name": "Henadeera Arachchige Ishantha Pasindu Sandaruwan Henadeera", "address": "61/A/1, Makilangamuwa, Ganemulla" },
  { "name": "Hettige Don Sahan Kaveeshwara Samaranayake", "address": "308/2, JayaMawatha,Polpithimukalana, Kandana" },
  { "name": "Indran Arish Nimrod Lakshan", "address": "No 21, Samagi Mawatha, Ragama" },
  { "name": "Jayamuni Thewani Ranadi Silva", "address": "450/A, Podiweekumbura, Ragama" },
  { "name": "Jayaweera Arachchige shriyantha Jayaweera", "address": "1b, Ganga Me, Kanuwana Watta, Ekala" },
  { "name": "Kalubowilage Jude Sulalith Kingsly Perera", "address": "193/4, Church Road,Gampaha." },
  { "name": "Karunasingha Arachchige Sewmini Dinethri Thilakasiri", "address": "\" 115/C,Bollatha,Ganemulla \"" },
  { "name": "Kasun Rajapaksha", "address": "" },
  { "name": "Madawala Hangiri Gedara Lahiru Srimal Chathuranga Senevirathne", "address": "No 37/1,Madawala, Galagedara." },
  { "name": "Mathara Arachchige Priyantha Pushpa Kumara", "address": "532/1, Siriwardhana Road, Ragama" },
  { "name": "Mohomed Idris Dole", "address": "No:09,John Keels,Ragama." },
  { "name": "Mukundadura Ranjith Soyza", "address": "428/8, Podiveekumbura, Ragama" },
  { "name": "Nishadi Perera", "address": "" },
  { "name": "Paskuwal Wasanthalage Damitha Madubhashani Kumari", "address": "No:50/29/C,Lakeside Watta,Batuwatta." },
  { "name": "Rajakaruna Mudiyanselage Ishini Amanda Rajakaruna", "address": "85 1/9,Ketagewatte,Ragama." },
  { "name": "Rajapakshage Lahiru Sandaruwan Rajapaksha", "address": "Rote Gedara, Weli Amuna, Valasmulla" },
  { "name": "Rajapakshage Madhusha Dilshan Rajapaksha", "address": "No 214/2, Mahara-Nugegoda, Ragama" },
  { "name": "Sarath Kumara", "address": "No:145/2A,Wewalduwa,Kelaniya." },
  { "name": "Senadheerage Thilak Premalal Senadheera", "address": "72/B, Oruthota, Gampaha" },
  { "name": "Sumal Sudarshana Luwishewa", "address": "211/45,Balabowa West,Dewalapola,Gampaha." },
  { "name": "Udawaththage Sanjeewa Jayalath Kumara", "address": "18 Kanuwa, Irrigation Road,Namalawa, Mahakalugolla" },
  { "name": "W.M.R Sampath Wijesundara", "address": "Opisanagedara,Waththegedara,Polgahawela" },
  { "name": "etheegiya Isuru Sampath Silva", "address": "" },
  { "name": "Ganeshan Greshan", "address": "37/1, Madawala, Galagedara" },
  { "name": "Kakunugodage Sithara Madusanka", "address": "No:988,Lankamatha Road,Annasihena,Ragama" },
  { "name": "Kaluthara Koralage Dilan Darshana Brito Adikaram Appuhami", "address": "No 229,Beragala Road,Ihala Kosgama." },
  { "name": "Kudamaduwage Manoj Lasith Kumara Fernando", "address": "No 110/5,Ewatagahawaththa Road,Katuwawala,Boralesgamuwa." },
  { "name": "Mallawage Thusitha Dilshan Perera", "address": "No:84/11/G-1,Keraga Pokuna,Wattala." },
  { "name": "Sithira Jithmal Heenatigala", "address": "Horakada,Ginigathena" },
  { "name": "Kuruppu Arachchige Srika Manori Perera", "address": "113A,Thewatte Road,Ragama." },
  { "name": "Mahannakkara Mohotti Arachchilage Gihan Sachira Perera", "address": "115/A,Anagi Mawatha,Asgiri Walpola,Udugampola." },
  { "name": "Sri Anura Lal Rebeira", "address": "113A,Thewatte Road,Ragama." },
  { "name": "Thiramunige Diluga", "address": "437/A, Polpithimukalana, Kandana" }
];

async function run() {
  console.log("Starting to update " + updates.length + " employee records...");
  
  // Fetch all employees
  const [employees] = await dbPool.query('SELECT id, name FROM employees');
  const employeeList = employees as { id: string, name: string }[];
  
  let count = 0;
  for (const emp of updates) {
    if (!emp.address) continue; // Skip empty addresses
    
    // Remove all whitespace from both the target name and the database names for matching
    const normalizedTargetName = emp.name.replace(/\s+/g, '').toLowerCase();
    const matchedEmployee = employeeList.find(dbEmp => 
      dbEmp.name && dbEmp.name.replace(/\s+/g, '').toLowerCase() === normalizedTargetName
    );

    if (matchedEmployee) {
      const [result] = await dbPool.query(
        "UPDATE employees SET address = ? WHERE id = ?",
        [emp.address.trim(), matchedEmployee.id]
      );
      if ((result as any).affectedRows > 0) {
        count += (result as any).affectedRows;
      }
    } else {
      console.log("Warning: Could not find employee matching name " + emp.name);
    }
  }
  console.log("Finished updating " + count + " employee addresses.");
  process.exit(0);
}

run().catch(console.error);
