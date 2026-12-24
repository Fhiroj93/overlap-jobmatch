/**
 * Skills we can recognise, written as "Name=other spelling|other spelling".
 * Adding a skill is a one-word pull request: put it in the right group and run the tests.
 *
 * Some words lead to a skill without being another name for it. A sign in front says how they are related:
 *   ~  a part or an example of it, so it proves the skill    Email marketing=~mailchimp
 *   ^  a wider word for it, so it only hints at the skill     Docker=^containerization
 *   !  another product that does the same job                 Zendesk=!freshdesk
 */
const GROUPS = {
  "Programming languages": `JavaScript=js|ecmascript|es6; TypeScript=ts; Python=python3; Java=core java|java 8|java 17; C; C++=cpp|c plus plus; C#=c sharp|csharp; Go=golang; Rust; Ruby; PHP; Swift; Kotlin; Dart; Scala; R; MATLAB; Perl; Lua; Julia; Haskell; Elixir; Clojure; Objective-C=objective c; Bash=shell scripting|shell script|bash scripting; PowerShell; SQL; PL/SQL=plsql; T-SQL=tsql; Solidity; VBA=excel macros; Assembly=assembly language; COBOL; Groovy; Apex=salesforce apex`,
  "Web frontend": `React=react.js|reactjs; Next.js=nextjs|next js; Vue=vue.js|vuejs; Nuxt=nuxt.js|nuxtjs; Angular=angularjs|angular.js; Svelte=~sveltekit; HTML=html5; CSS=css3; Sass=scss; Tailwind CSS=tailwind|tailwindcss; Bootstrap; Material UI=mui|material-ui; Redux=redux toolkit; jQuery; Webpack; Vite; Three.js=threejs; D3.js=d3|d3js; WebGL; Responsive design=responsive web design|mobile first; Web accessibility=wcag|a11y|accessibility; Progressive web apps=pwa|pwas; Astro; Remix; Storybook; Framer Motion; GSAP; TanStack Query=react query; Web performance=~core web vitals`,
  "Backend and APIs": `Node.js=nodejs|node js|node; Express=express.js|expressjs; NestJS=nest.js; Fastify; Django=~django rest framework|~drf; Flask; FastAPI=fast api; Spring Boot=springboot; Spring=spring framework|~spring mvc; Hibernate=^jpa; ASP.NET=asp.net core|asp.net mvc; .NET=.net core|dotnet|dot net; Laravel; Symfony; Ruby on Rails=rails; REST APIs=rest api|restful api|restful apis|rest|restful|restful services|web api|web apis; GraphQL=~apollo graphql; gRPC; WebSockets=websocket|~socket.io; Microservices=microservice|microservices architecture; Message queues=message queue|~rabbitmq|~sqs; Kafka=apache kafka; OAuth=oauth2|oauth 2.0|~openid connect; JWT=json web token|json web tokens; Webhooks=webhook; Serverless=~serverless framework|~aws lambda|~lambda functions|~cloud functions; Prisma; Celery; Nginx; tRPC; Entity Framework=entity framework core|ef core; API design=api development; Swagger=openapi`,
  "Mobile": `Android=android development|android studio|android sdk; iOS=ios development; React Native; Flutter; SwiftUI; Jetpack Compose; Xamarin; Ionic; Expo; Firebase=~firestore; Mobile development=mobile app development`,
  "Databases": `PostgreSQL=postgres|postgre sql; MySQL=my sql; MongoDB=mongo|mongo db|~mongoose; Redis; SQLite; Oracle Database=oracle db|oracle sql; SQL Server=mssql|ms sql|microsoft sql server; DynamoDB; Cassandra; Elasticsearch=elastic search|~elk; Neo4j; Supabase; MariaDB; Snowflake; BigQuery=google bigquery; Redshift=amazon redshift; Databases=dbms|rdbms|relational databases|relational database|database management; Stored procedures=stored procedure; Database design=data modeling|data modelling|schema design|~normalization; Pinecone; Vector databases=vector database|vector db|~chromadb|~faiss|~weaviate|~pgvector`,
  "Cloud and DevOps": `AWS=amazon web services; Azure=microsoft azure; Google Cloud=gcp|google cloud platform; Docker=^containerization; Kubernetes=k8s; Terraform; Ansible; Jenkins; GitHub Actions; GitLab CI=gitlab ci/cd; CI/CD=continuous integration|continuous delivery|continuous deployment|ci cd pipelines; Linux=~ubuntu|unix|~red hat; Helm; Prometheus; Grafana; Datadog; CloudFormation=aws cloudformation; EC2=amazon ec2; S3=amazon s3; Vercel; Netlify; Heroku; Cloudflare; Infrastructure as code=iac; Site reliability=sre|site reliability engineering; Monitoring=observability; Argo CD=argocd; Azure DevOps=azure pipelines; Networking=computer networks|~tcp/ip; System administration=sysadmin`,
  "Data and AI": `Machine learning=ml; Deep learning; Artificial intelligence=ai; NLP=natural language processing; Computer vision=~opencv|image processing; TensorFlow; PyTorch=torch; Keras; scikit-learn=sklearn|scikit learn; pandas; NumPy; Matplotlib=!seaborn; Jupyter=jupyter notebook|jupyter notebooks; Apache Spark=pyspark|spark; Hadoop=~hdfs|~mapreduce; Airflow=apache airflow; dbt; ETL=etl pipelines|elt|data pipelines|data pipeline; Data analysis=data analytics|exploratory data analysis|eda; Data visualization=data visualisation; Data science; Data engineering; Statistics=statistical analysis|~hypothesis testing; A/B testing=ab testing|split testing; Power BI=powerbi|~dax; Tableau; Looker; Looker Studio=google data studio|data studio; Excel=microsoft excel|ms excel|advanced excel|~pivot tables|~vlookup|~xlookup; Google Sheets=google spreadsheets; Large language models=llm|llms|~gpt; Generative AI=gen ai|genai; Prompt engineering; RAG=retrieval augmented generation|retrieval-augmented generation; LangChain=~langgraph; LlamaIndex; Hugging Face=huggingface|~transformers; Fine-tuning=fine tuning|~lora; MLOps=~mlflow; AI agents=agentic ai|ai agent; Time series=time series forecasting|forecasting; Recommendation systems=recommender systems; Feature engineering; XGBoost=!lightgbm; SAS; SPSS; Stata; Web scraping=~beautifulsoup|~scrapy; Data cleaning=data wrangling|data preprocessing|data cleansing|clean data|cleaned data`,
  "Testing and quality": `Unit testing=unit tests; Test automation=automation testing|automated testing; Selenium=selenium webdriver; Cypress; Playwright; Jest; Vitest; JUnit; TestNG; Mockito; pytest; Postman; Manual testing=~test cases|~test case design; JMeter=^load testing|^performance testing; Regression testing; API testing; TDD=test driven development|test-driven development; BDD=~cucumber|~gherkin; Quality assurance=qa; Appium; Mocha`,
  "Computer science": `Data structures=data structures and algorithms|dsa; Algorithms; Object-oriented programming=oop|oops|object oriented programming; System design=distributed systems|high level design; Operating systems; Design patterns=solid principles; Functional programming; Concurrency=multithreading|multi-threading; Low-level design=lld; Caching; Debugging=troubleshooting; Compilers; Discrete mathematics; Software architecture`,
  "Security": `Cybersecurity=cyber security|information security|infosec; Penetration testing=pentesting|ethical hacking; OWASP=owasp top 10; Network security; SIEM=~splunk; Wireshark; Burp Suite; Vulnerability assessment=vulnerability management; IAM=identity and access management; Cryptography=encryption; Incident response; Metasploit; Nmap; SOC=security operations center; ISO 27001; Risk assessment=risk management; Compliance=~gdpr|~hipaa`,
  "Tools and ways of working": `Git=^version control; GitHub; GitLab; Bitbucket; Jira=atlassian jira; Confluence; Agile=agile methodology|agile methodologies; Scrum=~scrum master; Kanban; VS Code=visual studio code; Figma; Notion; Slack; Trello; Asana; SDLC=software development life cycle; Technical writing=documentation|technical documentation; Code review=code reviews; Pair programming; Zapier; n8n; Typing=typing speed|wpm; Make.com=integromat; Microsoft Office=ms office|office 365|microsoft 365; Google Workspace=g suite|google docs; PowerPoint=ms powerpoint|microsoft powerpoint; Microsoft Word=ms word; No-code=low-code|low code|no code|~bubble.io`,
  "Design": `UI design=user interface design|ui/ux|ui ux; UX design=user experience design|user experience; User research=~usability testing|~user interviews; Wireframing=wireframes; Prototyping=prototypes; Design systems=design system; Adobe Photoshop=photoshop; Adobe Illustrator=illustrator; Adobe XD; Adobe InDesign=indesign; After Effects=adobe after effects|^motion graphics; Premiere Pro=adobe premiere|adobe premiere pro; Sketch; Canva; Typography; Branding=brand identity; Graphic design; Video editing=~final cut pro|~davinci resolve; Blender=^3d modeling|^3d modelling; AutoCAD=autocad 2d; SolidWorks; Revit; Webflow; WordPress=~elementor; Shopify`,
  "Marketing and sales": `SEO=search engine optimization|search engine optimisation; Google Ads=google adwords|adwords; SEM=search engine marketing|ppc|pay per click; Google Analytics=ga4|google analytics 4; Google Search Console=search console; Content marketing=content strategy; Content writing=copywriting|blog writing|blog posts|blog articles|article writing; Social media marketing=social media|social media management|smm; Email marketing=~mailchimp|~klaviyo|~newsletter|~newsletters|email campaigns; Digital marketing; Performance marketing=paid marketing|paid media|paid campaigns; Market research; Meta Ads=facebook ads|instagram ads; Keyword research=research keywords; Marketing automation=~marketo; HubSpot; CRM=customer relationship management|~zoho crm; Salesforce=salesforce crm; Lead generation=~prospecting; Cold calling; Negotiation; B2B sales=b2b; Account management=key account management; Business development; Sales forecasting; Brand management; Public relations; E-commerce=ecommerce; Influencer marketing; Conversion rate optimization=cro|landing pages|landing page optimization; Google Tag Manager; Telecalling=tele calling|outbound calls|outbound calling|telesales; Upselling=cross-selling|cross selling; Field sales=field work; Retail sales=store sales; Customer retention=churn|churn reduction; Customer onboarding=onboard new customers|onboarding customers; SaaS=software as a service`,
  "Business and finance": `Project management=~pmp|~project planning; Product management=~product strategy|~product roadmap; Business analysis=business analyst|~requirements gathering|~requirement gathering; Stakeholder management=stakeholder engagement; Financial analysis; Financial modeling=financial modelling|~dcf; Accounting=bookkeeping|book keeping|general ledger|day to day accounting|books of accounts; Taxation=direct tax|indirect tax|tax filing; GST=gst filing|gst returns|gst return|gstr|gstr 1|gstr 3b; TDS=tds returns|tds return; Income tax=income tax returns|itr|itr filing; Auditing=audit|audits|~internal audit|~statutory audit|~statutory auditors|~vouching; Bank reconciliation=bank reconciliation statement|reconciliation|brs; Financial statements=balance sheet|balance sheets|profit and loss|p&l|accounts finalisation|accounts finalization|finalisation of accounts|finalization of accounts; Month-end closing=month end closing|month end close|month-end close|monthly closing; MIS reporting=mis reports|mis report|mis; Invoicing=invoices|invoice processing; PF and ESI=pf|esi|epf|esic; Costing=cost accounting; Budgeting=budget management; Tally=tally erp|tally prime; SAP=~sap fico|~sap hana|~sap mm|~sap sd; QuickBooks; Accounts payable=vendor payments; Accounts receivable=debtors|debtors ageing|payment follow up; Payroll=payroll processing; IFRS=!gaap|!ind as; Investment analysis=~equity research|~valuation; Supply chain=supply chain management|logistics; Procurement=vendor management; Inventory management; Operations management=process improvement; Six Sigma=lean six sigma|lean; ERP; OKRs=kpis|kpi; Strategic planning=strategy`,
  "People and support": `Recruitment=talent acquisition|~sourcing|end to end hiring|campus hiring|bulk hiring|hiring process; Onboarding=employee onboarding; Employee engagement=employee relations; HR operations=human resources|~hris|~hrms; Performance management; Training=training and development|learning and development; Customer service=customer support|customer success|customer care; Call handling=inbound calls|voice process|calls and chats; Live chat=chat support|chat process; Ticketing=ticketing system|ticketing tools; Technical support=help desk|it support; Zendesk=!freshdesk|!intercom; Event management=event planning; Data entry; Office administration=administrative support|front office|front desk|receptionist; Labour law=labor law|labour laws`,
  "Healthcare and science": `Patient care=nursing|nursing care|bedside care|direct patient care; Nursing registration=registered nurse|nursing council registration|nursing council|nurses and midwives council|rn license|rn licence; Critical care=icu|intensive care|intensive care unit|critical care unit|critically ill; Medication administration=administer medication|administer medications|administered medication|administer medicines|administering medication|medicine administration; IV therapy=iv medication|iv medications|iv fluids|iv cannulation|cannulation|iv infusion; Vital signs=vitals; Ventilator care=mechanical ventilation|ventilator|ventilators; Infection control=infection prevention|hand hygiene; Wound care=wound dressing|dressed wounds; Patient education=educate patients|educated patients|patient counselling|patient counseling|health education|family education|explained medicines|explain medicines|discharge advice; BLS and ACLS=bls|acls|cpr|basic life support|advanced cardiac life support; Triage; Emergency care=emergency nursing|emergency medicine; Operating theatre=operation theatre|operating room|scrub nurse; Dialysis=haemodialysis|hemodialysis; Care plans=care planning|nursing care plan|nursing care plans; NABH; Midwifery=labour room; Paediatric nursing=pediatric nursing|nicu|picu; Elderly care=geriatric care; Physiotherapy=physical therapy; Radiology=radiography; Pharmacy=dispensing; Counselling=counseling; Nutrition=dietetics|diet planning; Clinical research=clinical trials|gcp guidelines; Electronic health records=ehr|emr|electronic health record|electronic medical records|patient records; Medical coding=~icd-10|~medical billing; Pharmacology; Phlebotomy; First aid; Laboratory skills=lab techniques; Biotechnology; Microbiology; Molecular biology=~pcr; Chemistry=analytical chemistry|~hplc; Bioinformatics`,
  "Engineering": `Embedded systems=~embedded c|~firmware; IoT=internet of things; Arduino; Raspberry Pi; PCB design=~altium|~eagle; VLSI=~verilog|~vhdl; FPGA; PLC programming=plc|~scada; Robotics=~ros; CATIA; Creo; ANSYS=^finite element analysis|^fea; Mechanical design=cad; GD&T; Sheet metal design=sheet metal; Manufacturing drawings=2d drawings|detailed drawings|engineering drawings|2d manufacturing drawings; BOM=bill of materials|bill of material; Welding; Casting; Machining=cnc|cnc machining|cnc programming; Preventive maintenance; Production planning; FMEA=pfmea|dfmea; 5S=kaizen; HVAC; Quantity surveying=boq|bill of quantities|bar bending schedule; Site supervision=site execution; Land surveying=total station; Primavera; SketchUp; 3ds Max; V-Ray; Lumion; Interior design; Circuit design; Control systems; Civil engineering=structural analysis|staad pro; Quality control=quality management|~iso 9001; Signal processing=dsp; Thermodynamics; Manufacturing=lean manufacturing; Automotive=~can bus; Electrical wiring; Unity=unity3d; Unreal Engine; Game development=game design; AR/VR=augmented reality|virtual reality; Blockchain=~smart contracts|~web3|~ethereum`,
  "Teaching": `Teaching=classroom teaching|teaching experience; Lesson planning=lesson plans|lesson plan|plan lessons; Curriculum development=curriculum design|curriculum planning; Classroom management=classroom discipline|classroom environment|managed a class; Student assessment=question papers|exam papers|term exams|student evaluation|student assessments; Parent communication=parent-teacher meetings|ptm|communicate with parents; Digital teaching tools=smart class|smart classes|smart board|~google classroom|~geogebra; Mathematics=maths; Special education=inclusive education; Early childhood education=~montessori|preschool teaching; CBSE=cbse curriculum|cbse school; ICSE; IGCSE=cambridge curriculum|ib curriculum; CTET=tet|teacher eligibility test; Instructional design=articulate storyline|e-learning development; English language teaching=tesol|tefl|esl`,
  "Hospitality, retail and logistics": `Housekeeping; Food safety=~haccp|~fssai|food hygiene; Kitchen operations=food production; Point of sale=pos|pos system; Cash handling; Merchandising=visual merchandising; Warehouse operations=warehousing|warehouse management; Dispatch; Route planning; Forklift=forklift driving; Import and export=export documentation|customs clearance; Travel booking=~amadeus|ticket booking`,
  "Law, media and languages": `Contract drafting=drafting contracts|contract review; Legal research; Litigation; Corporate law=company law; Intellectual property=trademarks|ipr; Due diligence; Journalism=news writing; Proofreading=copy editing|copyediting; Scriptwriting=script writing; Photography; Translation; Transcription; Storytelling`,
  "Soft skills": `Communication=communication skills|written communication|verbal communication; Leadership=team leadership|team lead; Teamwork=collaboration|team player|cross-functional collaboration; Problem solving=problem-solving|analytical skills|analytical thinking; Critical thinking; Time management=prioritization|multitasking; Adaptability=flexibility; Creativity; Attention to detail=detail oriented|detail-oriented; Public speaking=presentation skills|presentations; Mentoring=coaching; Decision making=decision-making; Conflict resolution; Emotional intelligence; Ownership=self-starter|self motivated; Customer focus=customer-centric`,
} as const;

export type SkillGroup = keyof typeof GROUPS;

export interface Skill {
  name: string;
  group: SkillGroup;
}

/** How a word relates to the skill it leads to. */
export type Relation = "same" | "narrower" | "broader" | "sibling";
const SIGNS: Record<string, Relation> = { "~": "narrower", "^": "broader", "!": "sibling" };

export interface SkillHit extends Skill {
  /** How many times it appears. */
  count: number;
  /** The spelling that was used, which matters when an employer searches for a different one. */
  written: string[];
  /** Position of the first mention in the text. */
  index: number;
}

/**
 * Names that are also ordinary words or single letters. They only count when they look like a skill:
 * in a list ("Python, Go, C"), after "in" or "with", or next to another skill.
 */
const AMBIGUOUS = new Set([
  "C", "R", "Go", "Rust", "Ruby", "Swift", "Dart", "Julia", "Perl", "Express", "Spring", "Excel", "Sketch", "Slack", "Notion",
  "Unity", "Remix", "Astro", "Assembly", "Apex", "Flask", "Vite", "Jest", "Helm", "Mocha", "Expo", "Training", "Monitoring",
  "Compliance", "Ownership", "Lean", "Apache Spark", "Chemistry", "Automotive", "Manufacturing", "Statistics", "Teaching", "SOC", "Casting", "Welding", "Dispatch", "Translation",
  "Storytelling", "Triage", "Mathematics", "Pharmacy", "Nutrition", "Databases",
]);
/** Also verbs or nouns. In lower case ("we react quickly") they only count inside a list. */
const OFTEN_WORDS = new Set(["React", "Angular", "Airflow", "Backbone", "Celery", "Sass", "Prisma", "Selenium", "Cypress", "Playwright", "Postman", "Tableau", "Looker", "Datadog", "Jenkins", "Hadoop"]);
/** Short aliases that must be written in capitals to count. */
const CAPITALS_ONLY = new Set(["ml", "ai", "ts", "js", "es6", "qa", "rest", "r", "c", "bls", "cro", "sre", "soc", "lean", "cad", "eda", "dsp", "ros", "b2b", "sem", "smm", "drf", "fea", "tds", "iac", "mis", "pf", "esi", "itr", "brs", "tet", "ib", "pos", "ptm", "cnc", "5s", "bom", "esl"]);

interface Token {
  text: string;
  start: number;
  end: number;
}

const TOKEN = /\.?[A-Za-z0-9]+(?:\.[A-Za-z0-9]+)*(?:\+\+|\+|#)?/g;

function tokenise(text: string): Token[] {
  return [...text.matchAll(TOKEN)].map((match) => ({ text: match[0], start: match.index, end: match.index + match[0].length }));
}

function keyOf(text: string): string {
  return tokenise(text)
    .map((token) => token.text.toLowerCase())
    .join(" ");
}

export const SKILLS: Skill[] = [];
const LOOKUP = new Map<string, { skill: Skill; relation: Relation }>();
let longest = 1;

for (const [group, list] of Object.entries(GROUPS) as [SkillGroup, string][]) {
  for (const entry of list.split(";")) {
    const [name, aliases = ""] = entry.trim().split("=");
    const skill: Skill = { name, group };
    SKILLS.push(skill);
    for (const spelling of [name, ...aliases.split("|")]) {
      const key = keyOf(spelling);
      if (!key) continue;
      if (!LOOKUP.has(key)) LOOKUP.set(key, { skill, relation: SIGNS[spelling[0]] ?? "same" });
      longest = Math.max(longest, key.split(" ").length);
    }
  }
}

const LEADING_WORDS = /(?:\b(?:in|using|with|and|or|of|to|plus|via|like|including|know|knows|learn|learning|learned)|[,;|/•:(\n&]|^)\s*$/i;
const TRAILING_WORDS = /^\s*(?:$|[,;|/•)\n.&+]|(?:and|or|for|programming|language|developer|development|basics|framework|sdk|engineer|skills?)\b)/i;

function looksLikeSkill(text: string, start: number, end: number): boolean {
  return LEADING_WORDS.test(text.slice(Math.max(0, start - 14), start)) && TRAILING_WORDS.test(text.slice(end, end + 14));
}

/** Finds every known skill in a piece of text, longest names first ("Spring Boot" before "Spring"). */
export function findSkills(text: string): SkillHit[] {
  const tokens = tokenise(text);
  const hits = new Map<string, SkillHit>();
  for (let index = 0; index < tokens.length; ) {
    let used = 0;
    for (let length = Math.min(longest, tokens.length - index); length > 0 && !used; length--) {
      const slice = tokens.slice(index, index + length);
      // Words on different lines or in different sentences do not form one name.
      if (slice.some((token, at) => at > 0 && !/^[\s\-/&.]{1,3}$/.test(text.slice(slice[at - 1].end, token.start).replace(/\n/g, "\n\n\n\n")))) continue;
      const match = LOOKUP.get(slice.map((token) => token.text.toLowerCase()).join(" "));
      if (!match) continue;
      const start = slice[0].start;
      const end = slice[length - 1].end;
      const written = text.slice(start, end);
      const isShort = length === 1 && CAPITALS_ONLY.has(written.toLowerCase());
      if (isShort && written !== written.toUpperCase()) continue;
      if (length === 1 && AMBIGUOUS.has(match.skill.name) && (written[0] !== written[0].toUpperCase() || !looksLikeSkill(text, start, end))) continue;
      if (OFTEN_WORDS.has(match.skill.name) && written === match.skill.name.toLowerCase() && !looksLikeSkill(text, start, end)) continue;
      const existing = hits.get(match.skill.name);
      if (existing) {
        existing.count++;
        if (!existing.written.includes(written)) existing.written.push(written);
      } else hits.set(match.skill.name, { ...match.skill, count: 1, written: [written], index: start });
      used = length;
    }
    index += used || 1;
  }
  return [...hits.values()];
}

/** "Mailchimp" is narrower than the skill it leads to, "email marketing" is the same. */
export function relationOf(written: string): Relation {
  return LOOKUP.get(keyOf(written))?.relation ?? "same";
}

/** The skill with this exact name, or undefined. */
export function skillNamed(name: string): Skill | undefined {
  return LOOKUP.get(keyOf(name))?.skill;
}

/** Everyday words in other jobs: a teacher marks "unit tests", an electrician does "troubleshooting". */
const NEEDS_COMPANY = new Set(["Unit testing", "Networking", "Debugging", "Monitoring", "Concurrency", "Caching", "Compilers", "Algorithms", "Regression testing", "Webhooks", "Databases", "Assembly", "Software architecture"]);
const TECHNICAL_GROUPS = new Set<SkillGroup>(["Programming languages", "Web frontend", "Backend and APIs", "Mobile", "Databases", "Cloud and DevOps", "Data and AI", "Security"]);

/** Removes words that only mean a technical skill when other technical skills are in the same document. */
export function onlyInContext<T extends Skill>(hits: T[], wholeDocument: Skill[]): T[] {
  const technical = wholeDocument.filter((skill) => TECHNICAL_GROUPS.has(skill.group) && !NEEDS_COMPANY.has(skill.name)).length;
  return technical >= 2 ? hits : hits.filter((skill) => !NEEDS_COMPANY.has(skill.name));
}

/** A tool or a language, as opposed to a field of work such as "critical care" or "digital marketing". */
export function isTechnology(skill: Skill): boolean {
  return TECHNICAL_GROUPS.has(skill.group);
}

/** True when a skill can be learned and tested, false for personal qualities such as teamwork. */
export function isHardSkill(skill: Skill): boolean {
  return skill.group !== "Soft skills";
}
