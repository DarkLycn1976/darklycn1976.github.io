/** Text for the expertise, milestones and contact sections of the home page */

export const roles = "Product security · Vulnerability research";

export const expertise = [
  {
    name: "Source code audits",
    text: "I follow untrusted input through open source code until it reaches something it should not. Every report carries a minimised proof, a control case and the root cause.",
    tags: [
      "Path traversal",
      "Injection",
      "Deserialization",
      "SSRF",
      "Supply chain",
      "CI/CD",
    ],
  },
  {
    name: "Applications and APIs",
    text: "I test who is allowed to do what, and what happens in the layers between the browser and the server.",
    tags: [
      "IDOR",
      "Authentication bypass",
      "Business logic",
      "Request smuggling",
      "Cache poisoning",
      "OAuth",
    ],
  },
  {
    name: "AI and agents",
    text: "I look at what a model can be talked into, and at what its tools let it do once it has been.",
    tags: ["Prompt injection", "Agent tool permissions", "MCP server security"],
  },
  {
    name: "Red team and Active Directory",
    text: "I work from a first foothold towards the domain, and across the trusts between domains.",
    tags: [
      "Enumeration",
      "Privilege escalation",
      "Persistence",
      "Cross-trust attacks",
    ],
  },
];

export const milestones: { when: string; what: string; detail: string }[] = [
  {
    when: "2025 to present",
    what: "Product Security Engineer",
    detail: "",
  },
  {
    when: "2025",
    what: "ServiceNow CTF, NULLCON Goa",
    detail: "Won it, and placed in the top 3 at CloudSEK there.",
  },
  {
    when: "2024 to 2025",
    what: "Security Engineer, Vault Infosec",
    detail: "",
  },
  {
    when: "2024",
    what: "Enigma Expedition, ISACA Chennai",
    detail: "1st place.",
  },
  {
    when: "2023 to 2024",
    what: "Trainee Security Engineer, Auriseg",
    detail: "",
  },
  {
    when: "2023",
    what: "CyberHawkCTF",
    detail: "Organised it. It is now a TryHackMe room.",
  },
  {
    when: "2023",
    what: "IEEE ICNWC",
    detail: "Published “Growing Threats of Cyber Security”.",
  },
];

export const certifications = {
  listed: ["CRTP", "PNPT", "PT1", "eJPT", "CEH Practical"],
  total: 17,
};

export const contacts = [
  {
    name: "Email",
    handle: "krithik.whitehat@gmail.com",
    url: "mailto:krithik.whitehat@gmail.com",
  },
  {
    name: "LinkedIn",
    handle: "Krithik Babu P",
    url: "https://www.linkedin.com/in/krithik-babu-p-bb97431a9/",
  },
  {
    name: "GitHub",
    handle: "DarkLycn1976",
    url: "https://github.com/DarkLycn1976",
  },
  {
    name: "HackerOne",
    handle: "darklycn1976",
    url: "https://hackerone.com/darklycn1976",
  },
  {
    name: "TryHackMe",
    handle: "DarkLycn1976",
    url: "https://tryhackme.com/p/DarkLycn1976",
  },
];
