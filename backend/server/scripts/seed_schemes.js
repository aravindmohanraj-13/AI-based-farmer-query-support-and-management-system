import fs from 'fs';
import path from 'path';
import { defaultGovernmentSchemes } from '../data/defaultSchemes.js';

const dbFiles = [
  path.resolve('database/localDb.json'),
  path.resolve('../../database/localDb.json'),
  path.resolve('backend/server/database/localDb.json')
];

for (const dbPath of dbFiles) {
  if (fs.existsSync(dbPath)) {
    try {
      const raw = fs.readFileSync(dbPath, 'utf8');
      const db = JSON.parse(raw);
      
      // Update government schemes
      db.government_schemes = defaultGovernmentSchemes.map(s => ({
        ...s,
        createdAt: s.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }));

      // If user 1nnqx7k (Thialk P) exists, ensure a sample application is present
      const thilak = db.users ? db.users.find(u => u.fullName?.toLowerCase().includes('thialk') || u.username === 'thilak0329') : null;
      const userId = thilak ? thilak.id : (db.users && db.users[0] ? db.users[0].id : '1nnqx7k');

      if (!db.scheme_applications || db.scheme_applications.length === 0) {
        db.scheme_applications = [
          {
            id: 'app_pmkisan_thilak',
            reference_no: 'AS-PMKISAN-849201',
            scheme_id: 'scheme_pmkisan',
            schemeName: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
            user_id: userId,
            status: 'Under Verification',
            stage: 2,
            stage_title: 'Document Verification in Progress',
            officer_notes: 'Aadhaar e-KYC verified successfully. Land Patta verification in progress at Block Krishi Bhavan.',
            office_assigned: 'Thrissur Block Krishi Bhavan / Extension Office',
            applicant_name: thilak ? thilak.fullName : 'Thialk P',
            applicant_phone: thilak ? thilak.phone : '+91 9345838988',
            land_size: '2.5 Acres',
            survey_no: 'TN-412/1B',
            aadhaar_last4: '8921',
            details: 'Self-registered through PM-KISAN online portal. Direct Benefit Transfer installment scheduled.',
            createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: 'app_kcc_thilak',
            reference_no: 'AS-KCC-391824',
            scheme_id: 'scheme_kcc',
            schemeName: 'Kisan Credit Card (KCC) Scheme',
            user_id: userId,
            status: 'Approved',
            stage: 4,
            stage_title: 'Credit Limit Sanctioned (₹1,50,000)',
            officer_notes: 'Credit limit of ₹1,50,000 sanctioned at 4% annual interest with prompt repayment incentive. Card ready for collection at Canara Bank branch.',
            office_assigned: 'Canara Bank Lead Branch & Agricultural Extension Center',
            applicant_name: thilak ? thilak.fullName : 'Thialk P',
            applicant_phone: thilak ? thilak.phone : '+91 9345838988',
            land_size: '2.5 Acres',
            survey_no: 'TN-412/1B',
            aadhaar_last4: '8921',
            details: 'Sanctioned crop credit for cultivation of paddy and seasonal vegetables.',
            createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date().toISOString()
          }
        ];
      }

      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
      console.log(`✅ Successfully seeded schemes & applications into: ${dbPath}`);
    } catch (err) {
      console.error(`❌ Failed to update ${dbPath}:`, err);
    }
  }
}
