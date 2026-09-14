window.RIPPLE = {
 "meta": {
  "package": "PKG-0001",
  "schema": "ripple-logical-0.2",
  "launch": "Family F → Channel W",
  "snapshot": "2027-03-05",
  "windowStart": "2027-01-11",
  "targetDate": "2027-04-23",
  "hardStop": "2027-05-14",
  "weeksTotal": 15,
  "weekOfSnapshot": 8,
  "synthetic": true
 },
 "personas": [
  {
   "code": "P1",
   "label": "Program Manager (Launch Coordinator)"
  },
  {
   "code": "P2",
   "label": "Team Manager"
  },
  {
   "code": "P3",
   "label": "Leadership Consumer"
  }
 ],
 "orgRoles": [
  {
   "user": "Program manager",
   "userId": "USR-001",
   "role": "Program Manager",
   "roleCode": "PROGRAM_MANAGER",
   "persona": "P1",
   "team": ""
  },
  {
   "user": "Digital commerce leadership",
   "userId": "USR-002",
   "role": "Leadership",
   "roleCode": "LEADERSHIP",
   "persona": "P3",
   "team": ""
  },
  {
   "user": "Sponsor reviewer (reserved validator identity)",
   "userId": "USR-003",
   "role": "Reviewer (model validation only)",
   "roleCode": "REVIEWER",
   "persona": "P3",
   "team": ""
  },
  {
   "user": "Team manager, Product & Category Management",
   "userId": "USR-011",
   "role": "Launch Scope Owner",
   "roleCode": "LAUNCH_SCOPE_OWNER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Commerce Experience & Platform Engineering",
   "userId": "USR-017",
   "role": "Cutover Lead",
   "roleCode": "CUTOVER_LEAD",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Product & Category Management",
   "userId": "USR-011",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Program manager",
   "userId": "USR-001",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Product Data (Master Data)",
   "userId": "USR-012",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Pricing & Commercial Rules",
   "userId": "USR-014",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Inventory & Availability",
   "userId": "USR-015",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Search & Merchandising",
   "userId": "USR-016",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Commerce Experience & Platform Engineering",
   "userId": "USR-017",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Quality & Release Management",
   "userId": "USR-018",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Reliability & Operations",
   "userId": "USR-019",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Security & Compliance",
   "userId": "USR-020",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Program manager",
   "userId": "USR-001",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Program manager",
   "userId": "USR-001",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  },
  {
   "user": "Team manager, Content & Digital Assets (from 22 Feb)",
   "userId": "USR-021",
   "role": "Gate Approver",
   "roleCode": "GATE_APPROVER",
   "persona": "P2",
   "team": ""
  }
 ],
 "teams": [
  {
   "id": "TM-01",
   "label": "T1",
   "name": "Product & Category Management",
   "capability": "Defines the family, readiness requirements and launch measurement",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#C8102E",
   "manager": {
    "user": "Team manager, Product & Category Management",
    "userId": "USR-011",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-01"
   },
   "roles": [
    {
     "user": "Team manager, Product & Category Management",
     "userId": "USR-011",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-01"
    }
   ],
   "members": [
    {
     "id": "RS-0001",
     "name": "T1 lead 1",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Launch Measurement"
     ]
    },
    {
     "id": "RS-0002",
     "name": "T1 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Launch Measurement",
      "Product Data Governance"
     ]
    },
    {
     "id": "RS-0003",
     "name": "T1 mid 3 (part-time)",
     "seniority": "MID",
     "capacity": 0.5,
     "capacityUnit": false,
     "skills": [
      "Launch Measurement",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0011",
     "name": "Launch measurement readiness — Family F",
     "domain": "ANALYTICS",
     "state": "COMMITTED",
     "condition": "Launch outcome is measurable from day one"
    }
   ]
  },
  {
   "id": "TM-02",
   "label": "T2",
   "name": "Product Data (Master Data)",
   "capability": "Family/item setup, channel attribute completeness, classification",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#0A7C8A",
   "manager": {
    "user": "Team manager, Product Data (Master Data)",
    "userId": "USR-012",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-02"
   },
   "roles": [
    {
     "user": "Team manager, Product Data (Master Data)",
     "userId": "USR-012",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-02"
    }
   ],
   "members": [
    {
     "id": "RS-0004",
     "name": "T2 senior 1 (team manager, hands-on)",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Product Data Governance",
      "Taxonomy Classification",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0005",
     "name": "T2 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Product Data Governance",
      "Taxonomy Classification"
     ]
    },
    {
     "id": "RS-0006",
     "name": "T2 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Product Data Governance",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0007",
     "name": "T2 mid 4",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Product Data Governance",
      "Taxonomy Classification"
     ]
    },
    {
     "id": "RS-0008",
     "name": "T2 junior 5",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Product Data Governance"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0001",
     "name": "Product data readiness — Family F",
     "domain": "PRODUCT_DATA",
     "state": "COMMITTED",
     "condition": "Every family member exists as complete, classified, channel-valid master data"
    }
   ]
  },
  {
   "id": "TM-03",
   "label": "T3",
   "name": "Content & Digital Assets",
   "capability": "Copy, images, documents to channel standard",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#5B57C6",
   "manager": {
    "user": "Team manager, Content & Digital Assets (from 22 Feb)",
    "userId": "USR-021",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-03"
   },
   "roles": [
    {
     "user": "Team manager, Content & Digital Assets (from 22 Feb)",
     "userId": "USR-021",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-03"
    }
   ],
   "members": [
    {
     "id": "RS-0009",
     "name": "T3 senior 1",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Content Authoring",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0010",
     "name": "T3 mid 2",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Content Authoring",
      "Digital Asset Production"
     ]
    },
    {
     "id": "RS-0011",
     "name": "T3 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Content Authoring"
     ]
    },
    {
     "id": "RS-CU01",
     "name": "T3 contract copy pool (2-FTE capacity unit)",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": true,
     "skills": [
      "Content Authoring"
     ]
    },
    {
     "id": "RS-0012",
     "name": "T3 junior 4",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Content Authoring",
      "Digital Asset Production",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0002",
     "name": "Content and asset readiness — Family F",
     "domain": "CONTENT",
     "state": "COMMITTED",
     "condition": "Every family member has channel-standard copy, images and documents, approved; the regulated-content member group carries its compliance statement"
    }
   ]
  },
  {
   "id": "TM-04",
   "label": "T4",
   "name": "Pricing & Commercial Rules",
   "capability": "Price setup and rule readiness",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#2E7D46",
   "manager": {
    "user": "Team manager, Pricing & Commercial Rules",
    "userId": "USR-014",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-04"
   },
   "roles": [
    {
     "user": "Team manager, Pricing & Commercial Rules",
     "userId": "USR-014",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-04"
    }
   ],
   "members": [
    {
     "id": "RS-0013",
     "name": "T4 lead 1 (team manager, hands-on)",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Pricing Configuration",
      "Channel Attribute Standard",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0014",
     "name": "T4 mid 2",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Pricing Configuration",
      "Channel Attribute Standard"
     ]
    },
    {
     "id": "RS-0015",
     "name": "T4 junior 3 (part-time)",
     "seniority": "JUNIOR",
     "capacity": 0.5,
     "capacityUnit": false,
     "skills": [
      "Pricing Configuration",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0003",
     "name": "Pricing readiness — Family F",
     "domain": "PRICING",
     "state": "SATISFIED",
     "condition": "Every family member is priced in the source system with approved commercial rules"
    }
   ]
  },
  {
   "id": "TM-05",
   "label": "T5",
   "name": "Inventory & Availability",
   "capability": "Availability configuration, fulfilment eligibility, go-live stock position",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#B4690E",
   "manager": {
    "user": "Team manager, Inventory & Availability",
    "userId": "USR-015",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-05"
   },
   "roles": [
    {
     "user": "Team manager, Inventory & Availability",
     "userId": "USR-015",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-05"
    }
   ],
   "members": [
    {
     "id": "RS-0016",
     "name": "T5 lead 1",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Availability Configuration"
     ]
    },
    {
     "id": "RS-0017",
     "name": "T5 mid 2",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Availability Configuration",
      "Fulfilment Rules"
     ]
    },
    {
     "id": "RS-0018",
     "name": "T5 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Availability Configuration",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0004",
     "name": "Availability and fulfilment readiness — Family F",
     "domain": "AVAILABILITY",
     "state": "COMMITTED",
     "condition": "Every family member shows availability and is fulfilment-eligible; a go-live stock position is documented"
    }
   ]
  },
  {
   "id": "TM-06",
   "label": "T6",
   "name": "Search & Merchandising",
   "capability": "Placement, facets, synonyms, index inclusion, merchandising rules",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#8A2D5C",
   "manager": {
    "user": "Team manager, Search & Merchandising",
    "userId": "USR-016",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-06"
   },
   "roles": [
    {
     "user": "Team manager, Search & Merchandising",
     "userId": "USR-016",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-06"
    }
   ],
   "members": [
    {
     "id": "RS-0019",
     "name": "T6 senior 1 (team manager, hands-on)",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Search Platform Config",
      "Merchandising Rules",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0020",
     "name": "T6 mid 2",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Search Platform Config",
      "Merchandising Rules"
     ]
    },
    {
     "id": "RS-0021",
     "name": "T6 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Search Platform Config",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0022",
     "name": "T6 junior 4",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Search Platform Config",
      "Merchandising Rules"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0005",
     "name": "Discovery readiness — Family F",
     "domain": "SEARCH",
     "state": "COMMITTED",
     "condition": "The family is findable on the channel: placed, faceted, indexed and merchandised"
    }
   ]
  },
  {
   "id": "TM-07",
   "label": "T7",
   "name": "Commerce Experience & Platform Engineering",
   "capability": "Storefront, supporting services, downstream integration, tagging, cutover",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#1F6FB2",
   "manager": {
    "user": "Team manager, Commerce Experience & Platform Engineering",
    "userId": "USR-017",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-07"
   },
   "roles": [
    {
     "user": "Team manager, Commerce Experience & Platform Engineering",
     "userId": "USR-017",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-07"
    }
   ],
   "members": [
    {
     "id": "RS-0023",
     "name": "T7 lead 1",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering"
     ]
    },
    {
     "id": "RS-0024",
     "name": "T7 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering",
      "Service Engineering",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0025",
     "name": "T7 senior 3",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering"
     ]
    },
    {
     "id": "RS-0026",
     "name": "T7 senior 4",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering",
      "Service Engineering"
     ]
    },
    {
     "id": "RS-0027",
     "name": "T7 mid 5",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0028",
     "name": "T7 mid 6",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering",
      "Service Engineering"
     ]
    },
    {
     "id": "RS-0029",
     "name": "T7 junior 7",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering"
     ]
    },
    {
     "id": "RS-0030",
     "name": "T7 junior 8",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Storefront Engineering",
      "Service Engineering",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0006",
     "name": "Experience readiness — Family F",
     "domain": "EXPERIENCE",
     "state": "COMMITTED",
     "condition": "The storefront renders the family correctly on every relevant page type"
    },
    {
     "id": "RQ-0007",
     "name": "Platform and integration readiness — Family F",
     "domain": "PLATFORM",
     "state": "COMMITTED",
     "condition": "Supporting services and downstream integration support the family under agreed interface contracts"
    }
   ]
  },
  {
   "id": "TM-08",
   "label": "T8",
   "name": "Quality & Release Management",
   "capability": "Integrated QA, test exit, release plan and cutover sequence",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#6C6A66",
   "manager": {
    "user": "Team manager, Quality & Release Management",
    "userId": "USR-018",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-08"
   },
   "roles": [
    {
     "user": "Team manager, Quality & Release Management",
     "userId": "USR-018",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-08"
    }
   ],
   "members": [
    {
     "id": "RS-0031",
     "name": "T8 lead 1",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Test Automation"
     ]
    },
    {
     "id": "RS-0032",
     "name": "T8 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Test Automation",
      "Release Coordination"
     ]
    },
    {
     "id": "RS-0033",
     "name": "T8 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Test Automation",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0034",
     "name": "T8 mid 4",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Test Automation",
      "Release Coordination"
     ]
    },
    {
     "id": "RS-0035",
     "name": "T8 junior 5 (part-time)",
     "seniority": "JUNIOR",
     "capacity": 0.5,
     "capacityUnit": false,
     "skills": [
      "Test Automation"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0008",
     "name": "Quality and release readiness — Family F",
     "domain": "QA",
     "state": "COMMITTED",
     "condition": "The family works end-to-end and may be released"
    }
   ]
  },
  {
   "id": "TM-09",
   "label": "T9",
   "name": "Reliability & Operations",
   "capability": "Performance/resilience validation, capacity, monitoring, runbooks, stability watch",
   "week": "SUN_THU",
   "dayHours": 8.0,
   "color": "#A03E2E",
   "manager": {
    "user": "Team manager, Reliability & Operations",
    "userId": "USR-019",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-09"
   },
   "roles": [
    {
     "user": "Team manager, Reliability & Operations",
     "userId": "USR-019",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-09"
    }
   ],
   "members": [
    {
     "id": "RS-0036",
     "name": "T9 lead 1",
     "seniority": "LEAD",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Performance Engineering",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0037",
     "name": "T9 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Performance Engineering",
      "Observability"
     ]
    },
    {
     "id": "RS-0038",
     "name": "T9 mid 3",
     "seniority": "MID",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Performance Engineering"
     ]
    },
    {
     "id": "RS-0039",
     "name": "T9 junior 4",
     "seniority": "JUNIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Performance Engineering",
      "Observability",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0009",
     "name": "Reliability and operational readiness — Family F",
     "domain": "RELIABILITY",
     "state": "COMMITTED",
     "condition": "The launch holds under expected load and is operable with monitoring and runbooks"
    }
   ]
  },
  {
   "id": "TM-10",
   "label": "T10",
   "name": "Security & Compliance",
   "capability": "Security review of changes; compliance check of requirements and regulated content",
   "week": "MON_FRI",
   "dayHours": 8.0,
   "color": "#2C7A6B",
   "manager": {
    "user": "Team manager, Security & Compliance",
    "userId": "USR-020",
    "role": "Team Manager",
    "roleCode": "TEAM_MANAGER",
    "persona": "P2",
    "team": "TM-10"
   },
   "roles": [
    {
     "user": "Team manager, Security & Compliance",
     "userId": "USR-020",
     "role": "Team Manager",
     "roleCode": "TEAM_MANAGER",
     "persona": "P2",
     "team": "TM-10"
    }
   ],
   "members": [
    {
     "id": "RS-0040",
     "name": "T10 senior 1 (team manager, hands-on)",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Security Review",
      "Compliance Review",
      "Family F Domain Familiarity"
     ]
    },
    {
     "id": "RS-0041",
     "name": "T10 senior 2",
     "seniority": "SENIOR",
     "capacity": 1.0,
     "capacityUnit": false,
     "skills": [
      "Security Review",
      "Compliance Review"
     ]
    },
    {
     "id": "RS-0042",
     "name": "T10 mid 3 (part-time)",
     "seniority": "MID",
     "capacity": 0.5,
     "capacityUnit": false,
     "skills": [
      "Security Review",
      "Family F Domain Familiarity"
     ]
    }
   ],
   "requirements": [
    {
     "id": "RQ-0010",
     "name": "Security and compliance readiness — Family F",
     "domain": "SECURITY",
     "state": "COMMITTED",
     "condition": "Launch changes are security-reviewed; regulated content is compliance-cleared"
    }
   ]
  }
 ],
 "commitments": [
  {
   "id": "CMT-0001",
   "label": "C-01",
   "name": "Launch scope approved",
   "outcome": "The launch scope record for Family F on Channel W is approved by the Launch Scope Owner and visible to every team.",
   "team": "TM-01",
   "phase": "PH-00",
   "phaseName": "Launch initiation & scope",
   "phaseSeq": 0,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-01-11",
   "end": "2027-01-15",
   "effort": 0.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 1.0,
    "total": 1.0,
    "unit": "CHECKLIST_ITEM",
    "forecast": "2027-01-15",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-02",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-03",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-04",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-05",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-06",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-08",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-09",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-10",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Scope record state APPROVED with an approval by the Launch Scope Owner",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0002",
   "label": "C-02",
   "name": "Readiness-requirement set issued",
   "outcome": "One product-readiness requirement per readiness domain is issued, each naming a responsible team and an acceptance condition.",
   "team": "TM-01",
   "phase": "PH-00",
   "phaseName": "Launch initiation & scope",
   "phaseSeq": 0,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-01-11",
   "end": "2027-01-15",
   "effort": 0.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 11.0,
    "total": 11.0,
    "unit": "ITEM",
    "forecast": "2027-01-15",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-02",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-03",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-04",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-05",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-06",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-08",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-09",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-10",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Eleven requirements exist, each with a responsible team",
     "state": "MET"
    },
    {
     "text": "No domain in the launch is without a requirement",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0003",
   "label": "C-03",
   "name": "Launch measurement definition issued",
   "outcome": "The measures by which launch success will be judged, and the events to be tagged, are defined and handed to engineering.",
   "team": "TM-01",
   "phase": "PH-01",
   "phaseName": "Product & readiness definition",
   "phaseSeq": 1,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-01-18",
   "end": "2027-01-29",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 1.0,
    "total": 1.0,
    "unit": "ITEM",
    "forecast": "2027-01-29",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Measurement specification accepted by the experience and platform team as tagging input",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0004",
   "label": "C-04",
   "name": "Family/item setup complete",
   "outcome": "Every family member exists as an item in the product-data source system with its family relationship set.",
   "team": "TM-02",
   "phase": "PH-02",
   "phaseName": "Product-data readiness",
   "phaseSeq": 2,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-01",
   "end": "2027-02-05",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-02-05",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-06",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-03",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "40 of 40 members exist with family relationship set",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0005",
   "label": "C-05",
   "name": "Required-attribute completeness for channel",
   "outcome": "Every family member carries 100 % of the channel-required attribute set, validated and approved in the product-data source system.",
   "team": "TM-02",
   "phase": "PH-02",
   "phaseName": "Product-data readiness",
   "phaseSeq": 2,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-02-08",
   "end": "2027-02-26",
   "effort": 7.0,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 7.0,
    "total": 9.0,
    "unit": "ATTRIBUTE_GROUP",
    "forecast": "2027-03-10",
    "reason": "EXTERNAL_INPUT_LATE",
    "narrative": "Supplier data received 3 Mar; two groups in validation"
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-06",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-03",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "100 % of required channel attributes populated and validated for every member",
     "state": "OPEN"
    },
    {
     "text": "Validation record present in the source system",
     "state": "OPEN"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0006",
   "label": "C-06",
   "name": "Taxonomy classification approved",
   "outcome": "Every family member is classified into the channel taxonomy and the classification is approved.",
   "team": "TM-02",
   "phase": "PH-02",
   "phaseName": "Product-data readiness",
   "phaseSeq": 2,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-15",
   "end": "2027-02-26",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-02-26",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-06",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Classification approved for 40 of 40 members",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0007",
   "label": "C-07",
   "name": "Content package complete to standard",
   "outcome": "Every family member has copy, images and documents meeting the channel content standard, ready for approval.",
   "team": "TM-03",
   "phase": "PH-03",
   "phaseName": "Content & asset readiness",
   "phaseSeq": 3,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-01",
   "end": "2027-03-05",
   "effort": 14.0,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-03-05",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [
    {
     "id": "IMP-0005",
     "name": "Regulated-content statement wording held by compliance",
     "kind": "BLOCKER",
     "state": "RESOLVED",
     "desc": "Compliance wording question held the package for three working days; resolved 2 Mar",
     "external": false,
     "blockingTeam": "TM-10"
    }
   ],
   "consumers": [
    {
     "team": "TM-06",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-07",
     "ack": "DISPUTED"
    }
   ],
   "criteria": [
    {
     "text": "Copy, images and documents present for 40 of 40 members",
     "state": "MET"
    },
    {
     "text": "Regulated-content member group carries its compliance statement",
     "state": "MET"
    }
   ],
   "resourceCount": 3
  },
  {
   "id": "CMT-0008",
   "label": "C-08",
   "name": "Content approvals recorded",
   "outcome": "Content approval workflow is closed for every family member.",
   "team": "TM-03",
   "phase": "PH-03",
   "phaseName": "Content & asset readiness",
   "phaseSeq": 3,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-08",
   "end": "2027-03-12",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-06",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Approval recorded for 40 of 40 members",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0009",
   "label": "C-09",
   "name": "Price setup complete",
   "outcome": "Every family member has a live price record in the pricing source system.",
   "team": "TM-04",
   "phase": "PH-04",
   "phaseName": "Commercial & availability readiness",
   "phaseSeq": 4,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-02-01",
   "end": "2027-02-12",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-02-12",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Price record live for 40 of 40 members",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0010",
   "label": "C-10",
   "name": "Pricing rules / eligibility configured",
   "outcome": "Commercial rules and customer eligibility for the family are configured and approved.",
   "team": "TM-04",
   "phase": "PH-04",
   "phaseName": "Commercial & availability readiness",
   "phaseSeq": 4,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-15",
   "end": "2027-02-19",
   "effort": 0.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 6.0,
    "total": 6.0,
    "unit": "RULE",
    "forecast": "2027-02-19",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Six pricing rules configured and approved",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0011",
   "label": "C-11",
   "name": "Price service readiness confirmed",
   "outcome": "The price service returns valid prices for the family in the pre-production environment, confirmed to engineering.",
   "team": "TM-04",
   "phase": "PH-04",
   "phaseName": "Commercial & availability readiness",
   "phaseSeq": 4,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-22",
   "end": "2027-02-26",
   "effort": 0.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 1.0,
    "total": 1.0,
    "unit": "SERVICE",
    "forecast": "2027-02-26",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Price service readiness state confirmed to the experience and platform team",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0012",
   "label": "C-12",
   "name": "Availability configuration complete",
   "outcome": "Availability messaging and inventory positioning are configured for every family member.",
   "team": "TM-05",
   "phase": "PH-04",
   "phaseName": "Commercial & availability readiness",
   "phaseSeq": 4,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-02-01",
   "end": "2027-02-12",
   "effort": 2.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-02-12",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Availability configured for 40 of 40 members",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0013",
   "label": "C-13",
   "name": "Fulfilment eligibility confirmed",
   "outcome": "Every family member is confirmed eligible for the channel's fulfilment paths.",
   "team": "TM-05",
   "phase": "PH-04",
   "phaseName": "Commercial & availability readiness",
   "phaseSeq": 4,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-15",
   "end": "2027-02-26",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 40.0,
    "total": 40.0,
    "unit": "ITEM",
    "forecast": "2027-02-26",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Fulfilment eligibility confirmed for 40 of 40 members",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0014",
   "label": "C-14",
   "name": "Go-live stock position documented",
   "outcome": "A documented go-live stock position exists for the family, based on the assumed inbound supply date.",
   "team": "TM-05",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-15",
   "end": "2027-04-02",
   "effort": 0.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [
    {
     "id": "IMP-0002",
     "name": "Inbound supply date for go-live stock position unconfirmed",
     "kind": "RISK",
     "state": "ESCALATED",
     "desc": "Assumed inbound supply date has no confirmation from outside the modeled network; escalated to the program manager",
     "external": true,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Go-live position document exists and is accepted by the reliability team",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0015",
   "label": "C-15",
   "name": "Taxonomy / navigation placement approved",
   "outcome": "The family's placement in channel navigation is approved.",
   "team": "TM-06",
   "phase": "PH-05",
   "phaseName": "Discovery readiness",
   "phaseSeq": 5,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-03-01",
   "end": "2027-03-12",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 6.0,
    "total": 14.0,
    "unit": "CHECKLIST_ITEM",
    "forecast": "2027-03-12",
    "reason": "DEPENDENCY_LATE",
    "narrative": "Placement on track; noting C-16/C-17 exposure to C-05 slip for the G3A gate"
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Placement approved on the 14-item placement checklist",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0016",
   "label": "C-16",
   "name": "Facets and synonyms configured",
   "outcome": "Facets and synonyms for the family are configured against the classified attribute set.",
   "team": "TM-06",
   "phase": "PH-05",
   "phaseName": "Discovery readiness",
   "phaseSeq": 5,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-01",
   "end": "2027-03-12",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [
    {
     "id": "IMP-0007",
     "name": "Facet configuration cannot start: attribute completeness late",
     "kind": "BLOCKER",
     "state": "OPEN",
     "desc": "Planned start 1 Mar passed; facet mapping needs the classified attribute set (forecast 10 Mar)",
     "external": false,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Facet and synonym rules configured for the family",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0017",
   "label": "C-17",
   "name": "Family indexed in pre-production",
   "outcome": "The family is indexed in the pre-production search environment and facets resolve.",
   "team": "TM-06",
   "phase": "PH-05",
   "phaseName": "Discovery readiness",
   "phaseSeq": 5,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-08",
   "end": "2027-03-19",
   "effort": 2.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [
    {
     "id": "IMP-0001",
     "name": "Indexing cannot start: attribute completeness late",
     "kind": "BLOCKER",
     "state": "OPEN",
     "desc": "Index job requires the complete classified attribute set; the attribute-completeness forecast (10 Mar) is after the planned start (8 Mar)",
     "external": false,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Family indexed in pre-production; facets resolve",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0018",
   "label": "C-18",
   "name": "Launch merchandising rules approved",
   "outcome": "Merchandising rules for the launch are configured and approved.",
   "team": "TM-06",
   "phase": "PH-05",
   "phaseName": "Discovery readiness",
   "phaseSeq": 5,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-08",
   "end": "2027-03-19",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Eight launch merchandising rules approved",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0019",
   "label": "C-19",
   "name": "Experience change dev-complete",
   "outcome": "Storefront changes needed to present the family are dev-complete with unit and integration tests.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-03-01",
   "end": "2027-03-19",
   "effort": 5.0,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 20.0,
    "total": 100.0,
    "unit": "PERCENT",
    "forecast": "2027-03-24",
    "reason": "CAPACITY_LOST",
    "narrative": "Senior storefront engineer on leave 8–19 Mar; junior substituted at full allocation; forecast slips three working days"
   },
   "impediments": [
    {
     "id": "IMP-0003",
     "name": "Senior storefront engineer on leave; junior substituted",
     "kind": "RISK",
     "state": "OPEN",
     "desc": "Junior substitution during 8–19 Mar; forecast slip of three working days",
     "external": false,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Experience change dev-complete with passing tests",
     "state": "OPEN"
    },
    {
     "text": "Rendering verified against the content package in pre-production",
     "state": "OPEN"
    }
   ],
   "resourceCount": 3
  },
  {
   "id": "CMT-0020",
   "label": "C-20",
   "name": "Supporting-service changes dev-complete",
   "outcome": "Changes to the three supporting services are dev-complete with tests.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-03-01",
   "end": "2027-03-12",
   "effort": 3.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 1.0,
    "total": 3.0,
    "unit": "SERVICE",
    "forecast": "2027-03-12",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Three service changes dev-complete with passing tests",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0021",
   "label": "C-21",
   "name": "Downstream integration change dev-complete",
   "outcome": "The integration change to downstream fulfilment systems is dev-complete with tests.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-02-22",
   "end": "2027-03-19",
   "effort": 5.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 30.0,
    "total": 100.0,
    "unit": "PERCENT",
    "forecast": "2027-03-19",
    "reason": "ESTIMATE_REVISED",
    "narrative": "Integration mapping larger than estimated; absorbed within window by lead pairing"
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Integration change dev-complete with passing tests",
     "state": "OPEN"
    },
    {
     "text": "Change record issued to the security team",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0022",
   "label": "C-22",
   "name": "Interface contracts agreed with consumers",
   "outcome": "Interface contracts for the changed services are agreed and versioned with every receiving team.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "DELIVERED",
   "start": "2027-02-08",
   "end": "2027-02-19",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 2.0,
    "total": 2.0,
    "unit": "ITEM",
    "forecast": "2027-02-19",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Every interface contract in state AGREED by its receiver",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0023",
   "label": "C-23",
   "name": "Measurement tagging implemented",
   "outcome": "Launch measurement tagging per the measurement definition is implemented and verified.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "IN_PROGRESS",
   "start": "2027-03-01",
   "end": "2027-03-19",
   "effort": 2.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 25.0,
    "total": 100.0,
    "unit": "PERCENT",
    "forecast": "2027-03-19",
    "reason": "OTHER",
    "narrative": "Tagging library upgrade pulled forward; no schedule effect"
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-01",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Tagging implemented per specification and verified in pre-production",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0024",
   "label": "C-24",
   "name": "Integrated test plan issued",
   "outcome": "The integrated test plan, naming each team's test exit obligation, is issued.",
   "team": "TM-08",
   "phase": "PH-01",
   "phaseName": "Product & readiness definition",
   "phaseSeq": 1,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-01-18",
   "end": "2027-01-29",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 1.0,
    "total": 1.0,
    "unit": "ITEM",
    "forecast": "2027-01-29",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-01",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-02",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-03",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-04",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-05",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-06",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-07",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-09",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-10",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Test plan issued with a test-exit obligation per contributing team",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0025",
   "label": "C-25",
   "name": "Test exit achieved",
   "outcome": "Integrated test exit is achieved: every contributing team's test exit sub-commitment is delivered and integrated defects are closed.",
   "team": "TM-08",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-16",
   "effort": 8.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [],
   "criteria": [
    {
     "text": "Every per-team test-exit sub-commitment DELIVERED",
     "state": "OPEN"
    },
    {
     "text": "No open integrated defect above the agreed severity",
     "state": "OPEN"
    }
   ],
   "resourceCount": 3
  },
  {
   "id": "CMT-0026",
   "label": "C-26",
   "name": "Cutover executed",
   "outcome": "The cutover sequence is executed and the family is live on the channel.",
   "team": "TM-07",
   "phase": "PH-08",
   "phaseName": "Launch / cutover",
   "phaseSeq": 8,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-04-19",
   "end": "2027-04-23",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-01",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Family live and post-publish verification complete",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0027",
   "label": "C-27",
   "name": "Release plan and cutover sequence approved",
   "outcome": "The release plan and cutover sequence are approved by every team in the sequence.",
   "team": "TM-08",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-04-05",
   "end": "2027-04-16",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-01",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-02",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-03",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-04",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-05",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-06",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-07",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-09",
     "ack": "ACKNOWLEDGED"
    },
    {
     "team": "TM-10",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Release plan approved; cutover sequence acknowledged by every team",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0028",
   "label": "C-28",
   "name": "Post-launch review input",
   "outcome": "Post-launch review input, including the measurement baseline, is issued.",
   "team": "TM-01",
   "phase": "PH-09",
   "phaseName": "Stabilisation",
   "phaseSeq": 9,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-04-26",
   "end": "2027-05-07",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [],
   "criteria": [
    {
     "text": "Measurement baseline captured and review input issued",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0029",
   "label": "C-29",
   "name": "Performance / resilience validation passed",
   "outcome": "Performance and resilience validation of the changed services and integration passes under the go-live traffic and stock assumptions.",
   "team": "TM-09",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-04-05",
   "end": "2027-04-16",
   "effort": 2.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [
    {
     "id": "IMP-0004",
     "name": "Interface contract v2 not re-agreed by reliability",
     "kind": "RISK",
     "state": "OPEN",
     "desc": "Contract changed 2 Mar; performance validation basis unclear until the reliability team re-agrees",
     "external": false,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Validation results within agreed thresholds",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0030",
   "label": "C-30",
   "name": "Operational readiness complete",
   "outcome": "Monitoring, runbooks and capacity are in place for the launch.",
   "team": "TM-09",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-29",
   "end": "2027-04-16",
   "effort": 4.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "PENDING"
    }
   ],
   "criteria": [
    {
     "text": "Operational readiness checklist complete",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0031",
   "label": "C-31",
   "name": "Post-launch stability window met",
   "outcome": "The agreed post-launch stability window is met without a severity-1 incident.",
   "team": "TM-09",
   "phase": "PH-09",
   "phaseName": "Stabilisation",
   "phaseSeq": 9,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-04-26",
   "end": "2027-05-07",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [],
   "criteria": [
    {
     "text": "Stability window met",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0032",
   "label": "C-32",
   "name": "Security review of launch changes closed",
   "outcome": "Security review of the platform and integration changes is closed with no open blocker.",
   "team": "TM-10",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 3.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [
    {
     "id": "IMP-0006",
     "name": "One medium security finding likely on the integration change",
     "kind": "RISK",
     "state": "OPEN",
     "desc": "Early review of the change record suggests one medium finding; may lead to a qualified G4 approval",
     "external": false,
     "blockingTeam": ""
    }
   ],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "PENDING"
    }
   ],
   "criteria": [
    {
     "text": "Security review closed; no open blocking finding",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0033",
   "label": "C-33a",
   "name": "Compliance check of readiness requirements complete",
   "outcome": "Each readiness requirement is checked for compliance implications and any regulated-content flag is recorded.",
   "team": "TM-10",
   "phase": "PH-01",
   "phaseName": "Product & readiness definition",
   "phaseSeq": 1,
   "parent": "",
   "state": "CLOSED",
   "start": "2027-01-18",
   "end": "2027-01-29",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": {
    "done": 11.0,
    "total": 11.0,
    "unit": "ITEM",
    "forecast": "2027-01-29",
    "reason": "ON_PLAN",
    "narrative": ""
   },
   "impediments": [],
   "consumers": [
    {
     "team": "TM-01",
     "ack": "RECEIVED"
    },
    {
     "team": "TM-08",
     "ack": "RECEIVED"
    }
   ],
   "criteria": [
    {
     "text": "Compliance check recorded for all eleven requirements",
     "state": "MET"
    }
   ],
   "resourceCount": 0
  },
  {
   "id": "CMT-0034",
   "label": "C-33b",
   "name": "Compliance review of regulated content complete",
   "outcome": "Regulated content for the flagged member group is compliance-reviewed and cleared.",
   "team": "TM-10",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-02",
   "effort": 1.0,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-01",
     "ack": "PENDING"
    },
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Compliance clearance recorded for the flagged member group",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0035",
   "label": "C-25.1",
   "name": "Content test exit (T3)",
   "outcome": "Content rendering and approval-state tests for the family pass in the integrated environment.",
   "team": "TM-03",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "CMT-0025",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Content test suite passed",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0036",
   "label": "C-25.2",
   "name": "Pricing test exit (T4)",
   "outcome": "Price and eligibility tests for the family pass in the integrated environment.",
   "team": "TM-04",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "CMT-0025",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Pricing test suite passed",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0037",
   "label": "C-25.3",
   "name": "Availability test exit (T5)",
   "outcome": "Availability and fulfilment-path tests for the family pass in the integrated environment.",
   "team": "TM-05",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "CMT-0025",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 1.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Availability test suite passed",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0038",
   "label": "C-25.4",
   "name": "Search test exit (T6)",
   "outcome": "Search, facet and merchandising tests for the family pass in the integrated environment.",
   "team": "TM-06",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "CMT-0025",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 2.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Search test suite passed",
     "state": "OPEN"
    }
   ],
   "resourceCount": 1
  },
  {
   "id": "CMT-0039",
   "label": "C-25.5",
   "name": "Experience and platform test exit (T7)",
   "outcome": "Experience, service, integration and tagging tests for the family pass in the integrated environment.",
   "team": "TM-07",
   "phase": "PH-07",
   "phaseName": "Integrated QA & release readiness",
   "phaseSeq": 7,
   "parent": "CMT-0025",
   "state": "ACCEPTED",
   "start": "2027-03-22",
   "end": "2027-04-09",
   "effort": 5.5,
   "effortUnit": "PERSON_WEEK",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Experience and platform test suites passed",
     "state": "OPEN"
    }
   ],
   "resourceCount": 2
  },
  {
   "id": "CMT-0040",
   "label": "C-34",
   "name": "Legacy category-page redirect built",
   "outcome": "Redirects from the legacy category page to the new family page are built. Cancelled at G1 as a scope cut.",
   "team": "TM-07",
   "phase": "PH-06",
   "phaseName": "Experience & platform change",
   "phaseSeq": 6,
   "parent": "",
   "state": "CANCELLED",
   "start": "2027-02-08",
   "end": "2027-03-05",
   "effort": 0.0,
   "effortUnit": "",
   "progress": null,
   "impediments": [],
   "consumers": [
    {
     "team": "TM-08",
     "ack": "ACKNOWLEDGED"
    }
   ],
   "criteria": [
    {
     "text": "Redirects in place for the legacy category page",
     "state": "OPEN"
    }
   ],
   "resourceCount": 0
  }
 ],
 "milestones": [
  {
   "id": "MS-G0",
   "label": "G0",
   "name": "Scope approved",
   "kind": "GATE",
   "date": "2027-01-15",
   "state": "PASSED",
   "phase": "PH-00"
  },
  {
   "id": "MS-G1",
   "label": "G1",
   "name": "Plan committed",
   "kind": "GATE",
   "date": "2027-01-29",
   "state": "PASSED",
   "phase": "PH-01"
  },
  {
   "id": "MS-G2A",
   "label": "G2A",
   "name": "Product data ready",
   "kind": "GATE",
   "date": "2027-02-26",
   "state": "OPEN",
   "phase": "PH-02"
  },
  {
   "id": "MS-G2C",
   "label": "G2C",
   "name": "Commercially ready",
   "kind": "GATE",
   "date": "2027-02-26",
   "state": "PASSED",
   "phase": "PH-04"
  },
  {
   "id": "MS-G2B",
   "label": "G2B",
   "name": "Content ready",
   "kind": "GATE",
   "date": "2027-03-12",
   "state": "PLANNED",
   "phase": "PH-03"
  },
  {
   "id": "MS-G3A",
   "label": "G3A",
   "name": "Discoverable",
   "kind": "GATE",
   "date": "2027-03-19",
   "state": "PLANNED",
   "phase": "PH-05"
  },
  {
   "id": "MS-G3B",
   "label": "G3B",
   "name": "Build complete",
   "kind": "GATE",
   "date": "2027-03-19",
   "state": "PLANNED",
   "phase": "PH-06"
  },
  {
   "id": "MS-G4",
   "label": "G4",
   "name": "Release readiness",
   "kind": "GATE",
   "date": "2027-04-16",
   "state": "PLANNED",
   "phase": "PH-07"
  },
  {
   "id": "MS-G5",
   "label": "G5",
   "name": "Go / No-go",
   "kind": "GATE",
   "date": "2027-04-21",
   "state": "PLANNED",
   "phase": "PH-08"
  },
  {
   "id": "MS-LIVE",
   "label": "MLIVE",
   "name": "Family F live on Channel W",
   "kind": "EVENT",
   "date": "2027-04-23",
   "state": "PLANNED",
   "phase": "PH-08"
  },
  {
   "id": "MS-G6",
   "label": "G6",
   "name": "Launch closed",
   "kind": "GATE",
   "date": "2027-05-07",
   "state": "PLANNED",
   "phase": "PH-09"
  }
 ],
 "dependencies": [
  {
   "from": "CMT-0002",
   "to": "CMT-0004",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0002",
   "to": "CMT-0007",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0002",
   "to": "CMT-0009",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0002",
   "to": "CMT-0012",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0002",
   "to": "CMT-0033",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0003",
   "to": "CMT-0023",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0004",
   "to": "CMT-0005",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0004",
   "to": "CMT-0006",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0005",
   "to": "CMT-0017",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0005",
   "to": "CMT-0016",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0005",
   "to": "CMT-0019",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": false
  },
  {
   "from": "CMT-0005",
   "to": "CMT-0007",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": false
  },
  {
   "from": "CMT-0006",
   "to": "CMT-0015",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0006",
   "to": "CMT-0016",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0007",
   "to": "CMT-0008",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0007",
   "to": "CMT-0017",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0007",
   "to": "CMT-0019",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": false
  },
  {
   "from": "CMT-0009",
   "to": "CMT-0010",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0010",
   "to": "CMT-0011",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0011",
   "to": "CMT-0020",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0012",
   "to": "CMT-0013",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0012",
   "to": "CMT-0020",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0013",
   "to": "CMT-0014",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0015",
   "to": "CMT-0019",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": false
  },
  {
   "from": "CMT-0022",
   "to": "CMT-0020",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0022",
   "to": "CMT-0021",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0022",
   "to": "CMT-0029",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0024",
   "to": "CMT-0025",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0016",
   "to": "CMT-0038",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0017",
   "to": "CMT-0038",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0018",
   "to": "CMT-0038",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0019",
   "to": "CMT-0039",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0020",
   "to": "CMT-0039",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0021",
   "to": "CMT-0039",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0023",
   "to": "CMT-0039",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0008",
   "to": "CMT-0035",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0011",
   "to": "CMT-0036",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0013",
   "to": "CMT-0037",
   "type": "FINISH_TO_START",
   "state": "SATISFIED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0014",
   "to": "CMT-0029",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0021",
   "to": "CMT-0032",
   "type": "FINISH_TO_START",
   "state": "CONFIRMED",
   "scheduleBearing": true
  },
  {
   "from": "CMT-0019",
   "to": "CMT-0032",
   "type": "FINISH_TO_START",
   "state": "ACKNOWLEDGED",
   "scheduleBearing": false
  }
 ],
 "constraints": [
  {
   "id": "CN-0001",
   "name": "Communicated target date",
   "kind": "TARGET_DATE",
   "date": "2027-04-23",
   "visibility": "ALL",
   "rationale": "Communicated go-live date for Family F on Channel W (synthetic)"
  },
  {
   "id": "CN-0002",
   "name": "Internal hard stop",
   "kind": "HARD_STOP",
   "date": "2027-05-14",
   "visibility": "PRIVILEGED",
   "rationale": "Internal hard stop set by leadership after the communicated target date (synthetic)"
  },
  {
   "id": "CN-0003",
   "name": "Schedule buffer policy",
   "kind": "BUFFER_POLICY",
   "date": "",
   "visibility": "ALL",
   "rationale": "Ten percent schedule buffer policy for the launch (synthetic)"
  },
  {
   "id": "CN-0004",
   "name": "QA window not shorter than build",
   "kind": "QA_NOT_SHORTER_THAN_BUILD",
   "date": "",
   "visibility": "ALL",
   "rationale": "Integrated QA window must be at least 1.0 × the longest build window it validates"
  }
 ]
};
