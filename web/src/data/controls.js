// CJISNest control checklist.
// A plain-English working checklist organised by the control families used in the
// modernized FBI CJIS Security Policy (CJISSECPOL v6.x, based on NIST SP 800-53).
// Summaries are paraphrased to help agencies organise their work. They are NOT the
// official policy text. Always confirm each requirement against the current
// CJISSECPOL published by the FBI CJIS Division and your state CJIS Systems Agency (CSA).
//
// Fields:  id, fam (family code), title, sum (summary), pri ("high" | "med" | "low"),
//          every (recurring review cadence in days, optional), tip (practical evidence idea)

export const POLICY_VERSION = "CJISSECPOL v6.1 (FBI CJIS Division, June 2026)";

export const FAMILIES = [
  { code: "AG", name: "Agreements & Formal Audits", icon: "🤝" },
  { code: "AT", name: "Awareness & Training", icon: "🎓" },
  { code: "IR", name: "Incident Response", icon: "🚨" },
  { code: "AU", name: "Audit & Accountability", icon: "📜" },
  { code: "AC", name: "Access Control", icon: "🔐" },
  { code: "IA", name: "Identification & Authentication", icon: "🪪" },
  { code: "CM", name: "Configuration Management", icon: "⚙️" },
  { code: "MP", name: "Media Protection", icon: "💾" },
  { code: "PE", name: "Physical & Environmental", icon: "🏢" },
  { code: "SC", name: "System & Communications Protection", icon: "🛡️" },
  { code: "PS", name: "Personnel Security", icon: "🧑‍✈️" },
  { code: "MD", name: "Mobile Devices", icon: "📱" },
  { code: "SA", name: "System & Services Acquisition", icon: "🛒" },
  { code: "SI", name: "System & Information Integrity", icon: "🩺" },
  { code: "MA", name: "Maintenance", icon: "🔧" },
  { code: "PL", name: "Planning", icon: "🗺️" },
  { code: "CP", name: "Contingency Planning", icon: "🧯" },
  { code: "RA", name: "Risk Assessment", icon: "📈" },
  { code: "CA", name: "Assessment, Authorization & Monitoring", icon: "✅" },
  { code: "SR", name: "Supply Chain Risk Management", icon: "🔗" },
];

const c = (id, fam, title, sum, pri = "med", every = 0, tip = "") => ({ id, fam, title, sum, pri, every, tip });

export const CONTROLS = [
  // Agreements & formal audits (CJIS-specific)
  c("AG-1", "AG", "Information exchange agreements", "Written agreements are in place before CJI is shared with any other agency, contractor or vendor, and they spell out security responsibilities.", "high", 365, "Signed user agreements / inter-agency MOUs"),
  c("AG-2", "AG", "CJIS Security Addendum for contractors", "Every private contractor with access to CJI has signed the CJIS Security Addendum, and certification pages are on file for each of their staff.", "high", 365, "Signed addendum + certification pages"),
  c("AG-3", "AG", "Management control agreements", "Where a non-criminal-justice agency (e.g. city IT) supports CJI systems, a management control agreement keeps the criminal justice agency in control.", "high", 365, "Signed MCA with city/county IT"),
  c("AG-4", "AG", "Local Agency Security Officer (LASO)", "A LASO is named, the CSA knows who it is, and they coordinate security for the agency.", "high", 365, "LASO appointment letter"),
  c("AG-5", "AG", "Audit readiness & prior findings", "Findings from the last CSA/FBI audit are tracked to closure, and the agency is ready for the next triennial audit.", "high", 90, "Corrective action plan with dates"),

  // Awareness & training
  c("AT-1", "AT", "Security awareness training policy", "A documented policy and procedure covers who must be trained, on what, and how often.", "med", 365, "Training policy document"),
  c("AT-2", "AT", "Literacy training for all personnel", "Everyone with unescorted access to CJI areas or systems completes security awareness training before access and at least annually.", "high", 365, "Training roster with completion dates"),
  c("AT-3", "AT", "Role-based training", "Users, privileged users and security staff get extra training that fits their role.", "high", 365, "Role-based course certificates"),
  c("AT-4", "AT", "Training records", "Training completion is recorded and the records are kept for audit.", "med", 365, "Export from CJIS Online / LMS"),

  // Incident response
  c("IR-1", "IR", "Incident response policy & plan", "A written plan explains how security incidents involving CJI are detected, reported, contained and recovered.", "high", 365, "Incident response plan"),
  c("IR-2", "IR", "Incident response training", "Staff with incident duties are trained on the plan.", "med", 365, "Training sign-in sheet"),
  c("IR-3", "IR", "Incident response testing", "The plan is exercised (tabletop or live) and lessons learned are recorded.", "med", 365, "Tabletop exercise report"),
  c("IR-4", "IR", "Incident handling & reporting to CSA", "Incidents are tracked, and reported to the state CSA ISO (and onward to the FBI) within the required time.", "high", 0, "Incident log + CSA report copies"),

  // Audit & accountability
  c("AU-1", "AU", "Audit logging policy", "A policy defines which events are logged on systems that process CJI.", "med", 365, "Logging policy"),
  c("AU-2", "AU", "Event logging", "Logons, failed logons, privilege changes, access to CJI and other key events are captured.", "high", 0, "SIEM/syslog configuration screenshot"),
  c("AU-3", "AU", "Content of audit records", "Each log entry shows what happened, when, where, the source, outcome and the user.", "med", 0, "Sample log entries"),
  c("AU-6", "AU", "Audit record review", "Logs are reviewed regularly for suspicious activity and findings are acted on.", "high", 7, "Weekly log review sign-off"),
  c("AU-9", "AU", "Protection of audit information", "Logs are protected from unauthorized change or deletion.", "med", 0, "Log server access list"),
  c("AU-11", "AU", "Audit record retention", "Audit records are kept for at least the retention period set by the policy (commonly one year) or longer if required.", "high", 0, "Retention settings"),

  // Access control
  c("AC-2", "AC", "Account management", "Accounts are approved, reviewed regularly, and disabled promptly when staff leave or no longer need access.", "high", 90, "Quarterly account review"),
  c("AC-3", "AC", "Access enforcement", "Systems only let users reach the CJI their job requires.", "high", 0, "Role/permission matrix"),
  c("AC-6", "AC", "Least privilege", "Admin rights are limited to the people who need them, and admins use separate accounts for admin work.", "high", 90, "Privileged user list"),
  c("AC-7", "AC", "Unsuccessful logon attempts", "Accounts lock after repeated failed logons (verify the exact threshold and lockout time in the current policy).", "med", 0, "Lockout policy screenshot"),
  c("AC-8", "AC", "System use notification", "A warning banner is shown before logon to systems that access CJI.", "low", 0, "Logon banner screenshot"),
  c("AC-11", "AC", "Device / session lock", "Screens lock after a period of inactivity (verify the maximum allowed time in the current policy).", "med", 0, "GPO screenshot"),
  c("AC-17", "AC", "Remote access", "Remote access to CJI is authorized, encrypted, monitored and uses MFA.", "high", 0, "VPN configuration"),
  c("AC-18", "AC", "Wireless access", "Wireless networks that carry CJI are secured, encrypted and separated from public Wi-Fi.", "med", 0, "Wi-Fi config"),
  c("AC-20", "AC", "Use of external systems", "Personally owned or third-party systems may only access CJI under documented rules.", "med", 0, "BYOD / external system policy"),

  // Identification & authentication
  c("IA-2", "IA", "Multi-factor authentication", "Users authenticate with MFA when accessing CJI, as required by the modernized policy.", "high", 0, "MFA enrollment report"),
  c("IA-4", "IA", "Identifier management", "Each user has a unique ID; shared or generic accounts are not used for CJI.", "high", 0, "User list showing unique IDs"),
  c("IA-5", "IA", "Authenticator management", "Passwords, tokens and certificates follow the CJIS authenticator rules (length, banned-password checks, resets).", "high", 0, "Password policy settings"),
  c("IA-8", "IA", "Non-agency users", "Contractors and other non-agency users are uniquely identified and authenticated too.", "med", 0, "Vendor account list"),
  c("IA-12", "IA", "Identity proofing", "A person's identity is verified before their account is created.", "med", 0, "Onboarding checklist"),

  // Configuration management
  c("CM-2", "CM", "Baseline configuration", "Approved secure baselines exist for workstations, servers and network devices.", "med", 365, "Baseline documents / CIS benchmark"),
  c("CM-3", "CM", "Change control", "Changes to CJI systems are requested, approved, tested and documented.", "med", 0, "Change tickets"),
  c("CM-7", "CM", "Least functionality", "Unneeded ports, services and software are disabled or removed.", "med", 0, "Hardening checklist"),
  c("CM-8", "CM", "System component inventory", "An up-to-date inventory lists every device and system that handles CJI.", "high", 180, "Asset inventory"),
  c("CM-11", "CM", "User-installed software", "Users cannot install software on CJI systems without approval.", "low", 0, "Software restriction policy"),
  c("CM-NET", "CM", "Network diagram", "A current network diagram shows how CJI flows, with encryption points and boundaries marked.", "high", 365, "Network topology diagram"),

  // Media protection
  c("MP-2", "MP", "Media access", "Only authorized people can access digital and physical media that contain CJI.", "med", 0, "Media access list"),
  c("MP-4", "MP", "Media storage", "Media with CJI is stored securely in a physically protected location.", "med", 0, "Storage room photo / log"),
  c("MP-5", "MP", "Media transport", "Media taken outside secure areas is protected and tracked (encrypted digital media).", "med", 0, "Transport log"),
  c("MP-6", "MP", "Media sanitization & disposal", "Media is wiped or destroyed before reuse or disposal, witnessed by authorized staff, and logged.", "high", 0, "Destruction certificates"),
  c("MP-7", "MP", "Media use", "Rules govern removable media such as USB drives on CJI systems.", "low", 0, "USB policy"),

  // Physical & environmental
  c("PE-2", "PE", "Physically secure location", "Areas where CJI is accessed are physically secure and the boundary is defined.", "high", 365, "Floor plan with secure areas"),
  c("PE-3", "PE", "Physical access control", "Entry to secure areas is controlled with badges/keys and visitors are escorted.", "high", 0, "Access control system report"),
  c("PE-5", "PE", "Output device placement", "Monitors and printers showing CJI are placed so unauthorized people cannot see them.", "low", 0, "Photo of terminal placement"),
  c("PE-8", "PE", "Visitor access records", "Visitor logs for secure areas are kept and reviewed.", "med", 90, "Visitor log"),

  // System & communications protection
  c("SC-7", "SC", "Boundary protection", "Firewalls and network segmentation protect CJI systems from other networks.", "high", 0, "Firewall rules export"),
  c("SC-8", "SC", "Encryption in transit", "CJI sent outside a physically secure location is encrypted with FIPS-validated cryptography.", "high", 0, "FIPS 140 certificate numbers"),
  c("SC-13", "SC", "Cryptographic protection", "Only approved, FIPS-validated cryptographic modules are used.", "high", 0, "Crypto module list"),
  c("SC-28", "SC", "Encryption at rest", "CJI stored outside a physically secure location is encrypted.", "high", 0, "BitLocker / disk encryption report"),
  c("SC-CLOUD", "SC", "Cloud services", "Any cloud service that stores or processes CJI meets CJIS requirements and is under agency control (e.g. key management, US data location).", "high", 365, "Cloud provider CJIS documentation"),

  // Personnel security
  c("PS-3", "PS", "Fingerprint background checks", "Everyone with unescorted access to CJI has a state and national fingerprint-based record check before or soon after access is granted.", "high", 0, "Fingerprint check dates per person"),
  c("PS-4", "PS", "Personnel termination", "Access is removed promptly when someone leaves, and badges/keys/devices are collected.", "high", 0, "Offboarding checklist"),
  c("PS-5", "PS", "Personnel transfer", "Access is reviewed and adjusted when someone changes role.", "med", 0, "Transfer checklist"),
  c("PS-7", "PS", "External personnel security", "Contractor and vendor staff meet the same screening and training rules.", "high", 365, "Vendor personnel roster"),

  // Mobile devices (CJIS-specific)
  c("MD-1", "MD", "Mobile device management", "Agency phones, tablets and laptops that access CJI are enrolled in MDM with remote wipe.", "high", 90, "MDM compliance report"),
  c("MD-2", "MD", "Mobile device security", "Mobile devices use screen locks, encryption, current OS updates and approved apps only.", "high", 0, "MDM policy settings"),
  c("MD-3", "MD", "Lost or stolen devices", "Lost or stolen devices are reported, locked or wiped quickly, and handled as incidents.", "med", 0, "Lost device procedure"),

  // System & services acquisition
  c("SA-4", "SA", "Acquisition requirements", "Contracts for CJI systems include CJIS security requirements.", "med", 0, "Contract security clauses"),
  c("SA-9", "SA", "External system services", "Outsourced IT and hosted services that touch CJI are documented and meet CJIS rules.", "high", 365, "Service provider list"),
  c("SA-22", "SA", "Unsupported system components", "Software and hardware that no longer receive security updates are replaced or have approved compensating controls.", "high", 180, "End-of-life report"),

  // System & information integrity
  c("SI-2", "SI", "Flaw remediation (patching)", "Security patches are tested and installed within defined timeframes.", "high", 30, "Patch compliance report"),
  c("SI-3", "SI", "Malicious code protection", "Anti-malware runs on all CJI systems and updates automatically.", "high", 0, "AV console report"),
  c("SI-4", "SI", "System monitoring", "Systems and networks are monitored for attacks and unusual activity.", "high", 0, "IDS/EDR alerts dashboard"),
  c("SI-5", "SI", "Security alerts & advisories", "The agency receives and acts on security advisories (e.g. CISA, vendor alerts).", "med", 30, "Advisory tracking"),
  c("SI-VS", "SI", "Vulnerability scanning", "Systems are scanned for vulnerabilities at least quarterly and after incidents, and findings are fixed.", "high", 90, "Scan reports with remediation"),
  c("SI-12", "SI", "Information retention", "CJI is retained and disposed of according to policy and law.", "low", 0, "Retention schedule"),

  // Maintenance
  c("MA-2", "MA", "Controlled maintenance", "Maintenance on CJI systems is scheduled, approved and logged.", "low", 0, "Maintenance log"),
  c("MA-4", "MA", "Nonlocal (remote) maintenance", "Remote vendor maintenance is approved, uses strong authentication and is monitored.", "med", 0, "Remote session log"),
  c("MA-5", "MA", "Maintenance personnel", "Maintenance staff without clearance are escorted and supervised.", "med", 0, "Escort log"),

  // Planning
  c("PL-2", "PL", "System security plan", "A security plan describes each CJI system, its boundary and how controls are implemented.", "high", 365, "System security plan"),
  c("PL-4", "PL", "Rules of behavior", "Users sign rules of behavior before getting access to CJI.", "med", 365, "Signed acknowledgements"),
  c("PL-POL", "PL", "Local security policy", "The agency's local security policy is current and at least as strict as CJISSECPOL.", "high", 365, "Approved local policy"),

  // Contingency planning
  c("CP-2", "CP", "Contingency plan", "A plan explains how to keep or restore CJI services during outages or disasters.", "med", 365, "Contingency plan"),
  c("CP-4", "CP", "Contingency plan testing", "The contingency plan is tested and updated.", "med", 365, "Test report"),
  c("CP-9", "CP", "System backup", "Backups are taken, encrypted, stored securely and restores are tested.", "high", 90, "Backup + restore test log"),

  // Risk assessment
  c("RA-3", "RA", "Risk assessment", "Risks to CJI systems are assessed and documented, and updated when things change.", "high", 365, "Risk assessment report"),
  c("RA-5", "RA", "Vulnerability monitoring", "Known vulnerabilities are tracked and prioritized for fixing.", "high", 90, "Vulnerability register"),

  // Assessment, authorization & monitoring
  c("CA-2", "CA", "Control assessments", "Security controls are assessed periodically to confirm they work.", "high", 365, "Self-assessment (this app's audit pack)"),
  c("CA-5", "CA", "Plan of action & milestones", "Gaps are tracked in a POA&M with owners and due dates.", "high", 30, "POA&M export"),
  c("CA-7", "CA", "Continuous monitoring", "A continuous monitoring strategy keeps an eye on control status between audits.", "high", 90, "Monitoring dashboard"),

  // Supply chain
  c("SR-2", "SR", "Supply chain risk management plan", "A plan covers risks from vendors, products and services used for CJI systems.", "med", 365, "SCRM plan"),
  c("SR-3", "SR", "Supply chain controls", "Vendors and products are vetted before purchase and monitored after.", "med", 365, "Vendor risk reviews"),
  c("SR-11", "SR", "Component authenticity", "Hardware and software come from trusted sources and are checked for tampering or counterfeits.", "low", 0, "Purchasing records"),
];

export const STATUSES = ["not_started", "in_progress", "implemented", "na"];
export const STATUS_LABEL = { not_started: "Not started", in_progress: "In progress", implemented: "Implemented", na: "Not applicable" };
export const PRI_WEIGHT = { high: 3, med: 2, low: 1 };

export const TRAINING_ROLES = [
  "All personnel (unescorted access)",
  "General user",
  "Privileged user",
  "Security personnel (LASO / ISO)",
];
