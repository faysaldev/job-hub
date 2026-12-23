import { escapeRegex } from "./query";

/** One name per skill, so "React", "react.js" and "ReactJS" are the same everywhere: job posts, profiles,
 * search and (from here on) matching. Each line is the name shown, then other spellings people use.
 * Case, spaces, dots, dashes and underscores never matter, so those variants need no entry. */
const SKILLS = `
JavaScript|js|ecmascript|es6
TypeScript|ts
React|react js
React Native|rn
Next.js|next
Vue|vue js
Nuxt|nuxt js
Angular|angular js
Svelte
Redux|redux toolkit
Node.js|node
Express|express js
NestJS|nest
HTML|html5
CSS|css3
Sass|scss
Tailwind CSS|tailwind
Bootstrap
jQuery
Python|python3
Django
Flask
FastAPI
Java
Spring Boot|spring
Kotlin
Swift
SwiftUI
Objective-C
Flutter
Dart
C
C++|cpp
C#|csharp|c sharp
.NET|dotnet|.net core
ASP.NET|asp.net core
Go|golang
Rust
Ruby
Ruby on Rails|rails|ror
PHP
Laravel
WordPress|wp
R
Scala
SQL
MySQL
PostgreSQL|postgres|psql
Microsoft SQL Server|mssql|sql server
SQLite
Oracle Database|oracle db
MongoDB|mongo
Mongoose
Redis
Elasticsearch|elastic search
Firebase
Supabase
GraphQL
REST APIs|rest|rest api|restful api|restful apis
WebSockets|websocket|socket io
Docker
Kubernetes|k8s
Terraform
Ansible
AWS|amazon web services
Microsoft Azure|azure
Google Cloud|gcp|google cloud platform
Linux
Nginx
CI/CD|cicd|continuous integration
GitHub Actions
Jenkins
Git
Kafka|apache kafka
RabbitMQ
Microservices|microservice
Machine Learning|ml
Deep Learning
TensorFlow
PyTorch
Pandas
NumPy
Data Analysis|data analytics
Data Visualization|data visualisation
Power BI
Tableau
Apache Spark|spark|pyspark
Unit Testing
Jest
Cypress
Playwright
Selenium
Manual Testing
Cybersecurity|cyber security|information security
Figma
Sketch
Adobe XD|xd
Photoshop|adobe photoshop
Illustrator|adobe illustrator
InDesign|adobe indesign
After Effects|adobe after effects
Premiere Pro|adobe premiere pro|adobe premiere
UI Design|user interface design
UX Design|user experience design
UI/UX Design|ui/ux|ux/ui|ux/ui design
Prototyping
Wireframing|wireframes
Branding
SEO|search engine optimization|search engine optimisation
SEM|search engine marketing
Google Ads|google adwords|adwords
Facebook Ads|meta ads
Google Analytics|ga4
Content Writing
Copywriting
Social Media Marketing|smm
Email Marketing
Digital Marketing
Market Research
Sales
Lead Generation|lead gen
CRM|customer relationship management
Salesforce
HubSpot
Negotiation
Customer Service|customer support
Account Management
Accounting
Bookkeeping
Financial Analysis
Payroll
Taxation|tax
QuickBooks
Microsoft Excel|excel|ms excel
Microsoft Office|ms office
Google Sheets
Recruiting|recruitment|talent acquisition
Onboarding
Employee Relations
Project Management
Product Management
Agile|agile methodology
Scrum
Jira
Supply Chain Management|supply chain
Logistics
Communication|communication skills
Leadership|team leadership
Problem Solving
Time Management
Teamwork|team work
`.trim().split("\n").map((line) => line.split("|"));

/** Ignores what people type differently. "+", "#" and "/" stay: C, C++ and C# are different skills. */
const keyOf = (value: string) => value.toLowerCase().replace(/[\s._-]+/g, "");
const known = new Map<string, string[]>();
for (const spellings of SKILLS) for (const spelling of spellings) known.set(keyOf(spelling), spellings);

/** Every skill offered as a suggestion while typing. */
export const SKILL_NAMES: readonly string[] = SKILLS.map(([name]) => name).sort((a, b) => a.localeCompare(b));

/** The shared name of a skill, or the text as written when it is not on the list. */
export const skillName = (value: string) => known.get(keyOf(value))?.[0] ?? value.trim().replace(/\s+/g, " ");

/** Shared names in the original order, each skill once. */
export const normalizeSkills = (values: string[]) => {
  const byKey = new Map<string, string>();
  for (const value of values) {
    const name = skillName(value);
    if (name && !byKey.has(keyOf(name))) byKey.set(keyOf(name), name);
  }
  return [...byKey.values()];
};

/** Matches a stored skill in any spelling, so records saved before the shared list are found too. */
export const skillPatterns = (value: string) => {
  // Between characters, allow what keyOf ignores: "nodejs" then finds "Node.js" and "node js".
  const loose = (spelling: string) => [...keyOf(spelling)].map((char) => escapeRegex(char)).join("[\\s._-]*");
  return (known.get(keyOf(value)) ?? [value]).filter((spelling) => keyOf(spelling))
    .map((spelling) => new RegExp(`^[\\s._-]*${loose(spelling)}[\\s._-]*$`, "i"));
};
/** Only for terms on the list; other searches already match by text. */
export const knownSkillPatterns = (value: string) => known.has(keyOf(value)) ? skillPatterns(value) : [];

/** Equal for every spelling of the same skill. */
export const skillKey = (value: string) => keyOf(skillName(value));
/** The shared name when the text is a known spelling, otherwise undefined. */
export const knownSkill = (value: string) => known.get(keyOf(value))?.[0];
