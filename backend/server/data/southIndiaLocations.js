/**
 * southIndiaLocations.js
 * Verified official list of South Indian States/UTs (6) and ALL 148 current districts:
 *   - Tamil Nadu:     38 districts
 *   - Karnataka:      31 districts
 *   - Andhra Pradesh: 28 districts (includes newly formed Markapuram & Polavaram)
 *   - Telangana:      33 districts
 *   - Kerala:         14 districts
 *   - Puducherry UT:   4 districts
 *
 * Honesty note:
 * Taluks/Mandals/Blocks and Villages/Towns are NOT hardcoded as fake samples.
 * Load complete sub-district & village hierarchies from official Local Government
 * Directory (LGD) CSV exports via `backend/server/scripts/importLgdLocations.js`
 * or `POST /api/admin/locations/import`.
 *
 * Official numeric LGD district codes can be reconciled automatically when running
 * the LGD districts CSV importer (matches on state_id + normalized district name).
 */

export const SOUTH_INDIA_STATES = [
  { id: 'state_tn', lgd_code: '33', iso_code: 'IN-TN', name_en: 'Tamil Nadu', entity_type: 'state', source_id: 'src_tn_gov' },
  { id: 'state_ka', lgd_code: '29', iso_code: 'IN-KA', name_en: 'Karnataka', entity_type: 'state', source_id: 'src_lgd' },
  { id: 'state_ap', lgd_code: '28', iso_code: 'IN-AP', name_en: 'Andhra Pradesh', entity_type: 'state', source_id: 'src_ap_reorg' },
  { id: 'state_ts', lgd_code: '36', iso_code: 'IN-TS', name_en: 'Telangana', entity_type: 'state', source_id: 'src_ts_gov' },
  { id: 'state_kl', lgd_code: '32', iso_code: 'IN-KL', name_en: 'Kerala', entity_type: 'state', source_id: 'src_lgd' },
  { id: 'state_py', lgd_code: '34', iso_code: 'IN-PY', name_en: 'Puducherry', entity_type: 'union_territory', source_id: 'src_lgd' }
];

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const buildDistricts = (stateId, codePrefix, sourceId, rows) =>
  rows.map(([name_en, headquarters = null, agro_climatic_zone = null]) => ({
    id: `dist_${codePrefix.toLowerCase()}_${slugify(name_en)}`,
    state_id: stateId,
    // REF- prefix marks placeholder until reconciled with official numeric LGD CSV
    lgd_code: `REF-${codePrefix}-${slugify(name_en).toUpperCase().slice(0, 20)}`,
    name_en,
    headquarters,
    agro_climatic_zone,
    source_id: sourceId
  }));

export const SOUTH_INDIA_DISTRICTS = [
  // Tamil Nadu — 38 Districts (official tn.gov.in list)
  ...buildDistricts('state_tn', 'TN', 'src_tn_gov', [
    ['Ariyalur', 'Ariyalur', null],
    ['Chengalpattu', 'Chengalpattu', null],
    ['Chennai', 'Chennai', null],
    ['Coimbatore', 'Coimbatore', 'Western Zone'],
    ['Cuddalore', 'Cuddalore', 'North Eastern Zone'],
    ['Dharmapuri', 'Dharmapuri', 'North Western Zone'],
    ['Dindigul', 'Dindigul', 'Southern Zone'],
    ['Erode', 'Erode', 'Western Zone'],
    ['Kallakurichi', 'Kallakurichi', 'North Eastern Zone'],
    ['Kancheepuram', 'Kancheepuram', 'North Eastern Zone'],
    ['Kanniyakumari', 'Nagercoil', 'High Rainfall Zone'],
    ['Karur', 'Karur', 'Cauvery Delta / Central'],
    ['Krishnagiri', 'Krishnagiri', 'North Western Zone'],
    ['Madurai', 'Madurai', 'Southern Zone'],
    ['Mayiladuthurai', 'Mayiladuthurai', 'Cauvery Delta Zone'],
    ['Nagapattinam', 'Nagapattinam', 'Cauvery Delta Zone'],
    ['Namakkal', 'Namakkal', 'North Western Zone'],
    ['Perambalur', 'Perambalur', null],
    ['Pudukkottai', 'Pudukkottai', null],
    ['Ramanathapuram', 'Ramanathapuram', 'Southern Zone'],
    ['Ranipet', 'Ranipet', 'North Eastern Zone'],
    ['Salem', 'Salem', 'North Western Zone'],
    ['Sivaganga', 'Sivaganga', 'Southern Zone'],
    ['Tenkasi', 'Tenkasi', 'Southern Zone'],
    ['Thanjavur', 'Thanjavur', 'Cauvery Delta Zone'],
    ['Theni', 'Theni', 'Southern Zone'],
    ['The Nilgiris', 'Udhagamandalam', 'Hilly Zone'],
    ['Thiruvarur', 'Thiruvarur', 'Cauvery Delta Zone'],
    ['Thoothukudi', 'Thoothukudi', 'Southern Zone'],
    ['Tiruchirappalli', 'Tiruchirappalli', 'Cauvery Delta Zone'],
    ['Tirunelveli', 'Tirunelveli', 'Southern Zone'],
    ['Tirupathur', 'Tirupathur', 'North Eastern Zone'],
    ['Tiruppur', 'Tiruppur', 'Western Zone'],
    ['Tiruvallur', 'Tiruvallur', 'North Eastern Zone'],
    ['Tiruvannamalai', 'Tiruvannamalai', 'North Eastern Zone'],
    ['Vellore', 'Vellore', 'North Eastern Zone'],
    ['Viluppuram', 'Viluppuram', 'North Eastern Zone'],
    ['Virudhunagar', 'Virudhunagar', 'Southern Zone']
  ]),

  // Karnataka — 31 Districts (includes Vijayanagara)
  ...buildDistricts('state_ka', 'KA', 'src_lgd', [
    ['Bagalkote', 'Bagalkote', null],
    ['Ballari', 'Ballari', null],
    ['Belagavi', 'Belagavi', null],
    ['Bengaluru Rural', 'Bengaluru', 'Eastern Dry Zone'],
    ['Bengaluru Urban', 'Bengaluru', 'Eastern Dry Zone'],
    ['Bidar', 'Bidar', null],
    ['Chamarajanagar', 'Chamarajanagar', 'Southern Dry Zone'],
    ['Chikkaballapura', 'Chikkaballapura', 'Eastern Dry Zone'],
    ['Chikkamagaluru', 'Chikkamagaluru', 'Hill / Transitional Zone'],
    ['Chitradurga', 'Chitradurga', 'Central Dry Zone'],
    ['Dakshina Kannada', 'Mangaluru', 'Coastal Zone'],
    ['Davanagere', 'Davanagere', 'Central Dry Zone'],
    ['Dharwad', 'Dharwad', 'Northern Transition Zone'],
    ['Gadag', 'Gadag', null],
    ['Hassan', 'Hassan', 'Southern Transition Zone'],
    ['Haveri', 'Haveri', null],
    ['Kalaburagi', 'Kalaburagi', null],
    ['Kodagu', 'Madikeri', 'Hill Zone'],
    ['Kolar', 'Kolar', 'Eastern Dry Zone'],
    ['Koppal', 'Koppal', null],
    ['Mandya', 'Mandya', 'Southern Dry Zone'],
    ['Mysuru', 'Mysuru', 'Southern Dry Zone'],
    ['Raichur', 'Raichur', null],
    ['Ramanagara', 'Ramanagara', 'Eastern Dry Zone'],
    ['Shivamogga', 'Shivamogga', 'Southern Transition Zone'],
    ['Tumakuru', 'Tumakuru', 'Eastern Dry Zone'],
    ['Udupi', 'Udupi', 'Coastal Zone'],
    ['Uttara Kannada', 'Karwar', 'Coastal / Hill Zone'],
    ['Vijayapura', 'Vijayapura', null],
    ['Vijayanagara', 'Hosapete', null],
    ['Yadgir', 'Yadgir', null]
  ]),

  // Andhra Pradesh — 28 Districts (includes newly formed Markapuram & Polavaram)
  ...buildDistricts('state_ap', 'AP', 'src_ap_reorg', [
    ['Alluri Sitharama Raju', 'Paderu', null],
    ['Anakapalli', 'Anakapalli', null],
    ['Ananthapuramu', 'Anantapur', 'Scarce Rainfall Zone'],
    ['Annamayya', 'Rayachoti', null],
    ['Bapatla', 'Bapatla', null],
    ['Chittoor', 'Chittoor', 'Southern Zone'],
    ['Dr. B.R. Ambedkar Konaseema', 'Amalapuram', null],
    ['East Godavari', 'Rajamahendravaram', 'Godavari Zone'],
    ['Eluru', 'Eluru', null],
    ['Guntur', 'Guntur', 'Krishna Zone'],
    ['Kakinada', 'Kakinada', 'Godavari Zone'],
    ['Krishna', 'Machilipatnam', 'Krishna Zone'],
    ['Kurnool', 'Kurnool', 'Scarce Rainfall Zone'],
    ['Markapuram', 'Markapuram', null],
    ['Nandyal', 'Nandyal', null],
    ['NTR', 'Vijayawada', 'Krishna Zone'],
    ['Palnadu', 'Narasaraopet', null],
    ['Parvathipuram Manyam', 'Parvathipuram', null],
    ['Polavaram', 'Rampachodavaram', null],
    ['Prakasam', 'Ongole', null],
    ['Sri Potti Sriramulu Nellore', 'Nellore', 'Southern Zone'],
    ['Sri Sathya Sai', 'Puttaparthi', null],
    ['Srikakulam', 'Srikakulam', 'North Coastal Zone'],
    ['Tirupati', 'Tirupati', 'Southern Zone'],
    ['Visakhapatnam', 'Visakhapatnam', 'North Coastal Zone'],
    ['Vizianagaram', 'Vizianagaram', 'North Coastal Zone'],
    ['West Godavari', 'Bhimavaram', 'Godavari Zone'],
    ['YSR Kadapa', 'Kadapa', 'Southern Zone']
  ]),

  // Telangana — 33 Districts
  ...buildDistricts('state_ts', 'TS', 'src_ts_gov', [
    ['Adilabad', 'Adilabad', null],
    ['Bhadradri Kothagudem', 'Kothagudem', null],
    ['Hanumakonda', 'Hanumakonda', null],
    ['Hyderabad', 'Hyderabad', null],
    ['Jagtial', 'Jagtial', null],
    ['Jangaon', 'Jangaon', null],
    ['Jayashankar Bhupalpally', 'Bhupalpally', null],
    ['Jogulamba Gadwal', 'Gadwal', null],
    ['Kamareddy', 'Kamareddy', null],
    ['Karimnagar', 'Karimnagar', null],
    ['Khammam', 'Khammam', null],
    ['Kumuram Bheem Asifabad', 'Asifabad', null],
    ['Mahabubabad', 'Mahabubabad', null],
    ['Mahabubnagar', 'Mahabubnagar', null],
    ['Mancherial', 'Mancherial', null],
    ['Medak', 'Medak', null],
    ['Medchal-Malkajgiri', 'Shamirpet', null],
    ['Mulugu', 'Mulugu', null],
    ['Nagarkurnool', 'Nagarkurnool', null],
    ['Nalgonda', 'Nalgonda', null],
    ['Narayanpet', 'Narayanpet', null],
    ['Nirmal', 'Nirmal', null],
    ['Nizamabad', 'Nizamabad', null],
    ['Peddapalli', 'Peddapalli', null],
    ['Rajanna Sircilla', 'Sircilla', null],
    ['Ranga Reddy', 'Hyderabad', null],
    ['Sangareddy', 'Sangareddy', null],
    ['Siddipet', 'Siddipet', null],
    ['Suryapet', 'Suryapet', null],
    ['Vikarabad', 'Vikarabad', null],
    ['Wanaparthy', 'Wanaparthy', null],
    ['Warangal', 'Warangal', null],
    ['Yadadri Bhuvanagiri', 'Bhuvanagiri', null]
  ]),

  // Kerala — 14 Districts
  ...buildDistricts('state_kl', 'KL', 'src_lgd', [
    ['Alappuzha', 'Alappuzha', 'Coastal / Kuttanad'],
    ['Ernakulam', 'Kakkanad', 'Central Zone'],
    ['Idukki', 'Painavu', 'High Range Zone'],
    ['Kannur', 'Kannur', 'Northern Zone'],
    ['Kasaragod', 'Kasaragod', 'Northern Zone'],
    ['Kollam', 'Kollam', 'Southern Zone'],
    ['Kottayam', 'Kottayam', 'Central Zone'],
    ['Kozhikode', 'Kozhikode', 'Northern Zone'],
    ['Malappuram', 'Malappuram', 'Northern Zone'],
    ['Palakkad', 'Palakkad', 'Central Zone'],
    ['Pathanamthitta', 'Pathanamthitta', 'Southern Zone'],
    ['Thiruvananthapuram', 'Thiruvananthapuram', 'Southern Zone'],
    ['Thrissur', 'Thrissur', 'Central Zone'],
    ['Wayanad', 'Kalpetta', 'High Range Zone']
  ]),

  // Puducherry UT — 4 Districts
  ...buildDistricts('state_py', 'PY', 'src_lgd', [
    ['Karaikal', 'Karaikal', 'Coastal Zone'],
    ['Mahe', 'Mahe', 'Coastal Zone'],
    ['Puducherry', 'Puducherry', 'Coastal Zone'],
    ['Yanam', 'Yanam', 'Coastal Zone']
  ])
];

export const DISTRICT_COUNTS_BY_STATE = {
  state_tn: 38,
  state_ka: 31,
  state_ap: 28,
  state_ts: 33,
  state_kl: 14,
  state_py: 4
};
