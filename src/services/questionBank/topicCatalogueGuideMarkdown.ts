/**
 * Exported Markdown content of `/docs/TOPIC_CATALOGUE_AND_QUESTION_UPLOAD_GUIDE.md`
 * so administrators can view or download the complete Topic Catalogue & Upload Guide
 * directly from the Admin Center Question Import page.
 */
export const TOPIC_CATALOGUE_AND_UPLOAD_GUIDE_MARKDOWN = `# ZUSTUDY — Approved Subject Curriculum, Unique Topic Catalogue & Bilingual MCQ Upload Guide

This reference document defines ZUSTUDY's **Approved Subject Curriculum**, **Permanent Unique Topic Codes (\`topic_code\`)**, **Language Policy**, and **Bilingual 4-Option MCQ Upload Formats (CSV & JSON)** for Indian Government & Competitive Examinations.

---

## Section A — Approved Subject & Topic Catalogue

ZUSTUDY standardizes **7 Core Competitive Exam Subjects** and **62 Active Core Topics** across **26 Chapters**:

| Subject Name (English) | Subject Name (Hindi) | Subject Code | Internal Subject ID | Chapters | Core Topics |
| :--- | :--- | :---: | :--- | :---: | :---: |
| **Quantitative Aptitude** | संख्यात्मक अभियोग्यता | \`QA\` | \`tax_subj_mathematics\` | 5 | 30 |
| **Verbal Reasoning** | भाषिक तर्कशक्ति (केवल पाठ-आधारित) | \`VR\` | \`tax_subj_reasoning\` | 3 | 10 |
| **English** | अंग्रेज़ी भाषा एवं बोधगम्यता | \`EN\` | \`tax_subj_english\` | 3 | 6 |
| **General Awareness** | सामान्य जागरूकता एवं सामान्य अध्ययन | \`GA\` | \`tax_subj_general_awareness\` | 6 | 6 |
| **Professional Knowledge** | व्यावसायिक ज्ञान (IT Officer) | \`PK\` | \`tax_subj_professional_knowledge\` | 2 | 2 |
| **Speed Maths** | स्पीड मैथ्स एवं गणना | \`SM\` | \`tax_subj_speed_maths\` | 3 | 4 |
| **Computer Knowledge** | कंप्यूटर ज्ञान एवं डिजिटल साक्षरता | \`CK\` | \`tax_subj_computer\` | 4 | 4 |
| **Total** | — | — | — | **26** | **62** |

---

### 1. Quantitative Aptitude (\`QA\`) — 5 Chapters · 30 Topics

- **Arithmetic (\`अंकगणित\`) — 16 Topics**:
  - \`QA-ARI-001\`: Number System (संख्या पद्धति)
  - \`QA-ARI-002\`: Simplification & Approximation (सरलीकरण और सन्निकटन)
  - \`QA-ARI-003\`: HCF & LCM (महत्तम समापवर्तक और लघुत्तम समापवर्त्य)
  - \`QA-ARI-004\`: Ratio & Proportion (अनुपात और समानुपात)
  - \`QA-ARI-005\`: Percentage (प्रतिशत)
  - \`QA-ARI-006\`: Profit, Loss & Discount (लाभ, हानि और बट्टा)
  - \`QA-ARI-007\`: Simple Interest (साधारण ब्याज)
  - \`QA-ARI-008\`: Compound Interest (चक्रवृद्धि ब्याज)
  - \`QA-ARI-009\`: Average (औसत)
  - \`QA-ARI-010\`: Mixture & Alligation (म मिश्रण और पृथक्करण)
  - \`QA-ARI-011\`: Partnership (साझेदारी)
  - \`QA-ARI-012\`: Problems on Ages (आयु संबंधी प्रश्न)
  - \`QA-ARI-013\`: Time & Work (समय और कार्य)
  - \`QA-ARI-014\`: Pipes & Cisterns (पाइप और टंकी)
  - \`QA-ARI-015\`: Time, Speed & Distance (समय, चाल और दूरी)
  - \`QA-ARI-016\`: Boats & Streams (नाव और धारा)
- **Algebra (\`बीजगणित\`) — 4 Topics**:
  - \`QA-ALG-001\`: Algebraic Identities (बीजगणितीय सर्वसमिकाएँ)
  - \`QA-ALG-002\`: Linear Equations (रैखिक समीकरण)
  - \`QA-ALG-003\`: Quadratic Equations (द्विघात समीकरण)
  - \`QA-ALG-004\`: Surds & Indices (घातांक और करणी)
- **Geometry & Mensuration (\`ज्यामिति और क्षेत्रमिति\`) — 6 Topics**:
  - \`QA-GEO-001\`: Lines & Angles (रेखाएँ और कोण)
  - \`QA-GEO-002\`: Triangles (त्रिभुज)
  - \`QA-GEO-003\`: Circles (वृत्त)
  - \`QA-GEO-004\`: Polygons & Quadrilaterals (बहुभुज और चतुर्भुज)
  - \`QA-GEO-005\`: 2D Mensuration (द्वि-आयामी क्षेत्रमिति (2D))
  - \`QA-GEO-006\`: 3D Mensuration (त्रि-आयामी क्षेत्रमिति (3D))
- **Trigonometry (\`त्रिकोणमिति\`) — 3 Topics**:
  - \`QA-TRI-001\`: Trigonometric Ratios (त्रिकोणमितीय अनुपात)
  - \`QA-TRI-002\`: Trigonometric Identities (त्रिकोणमितीय सर्वसमिकाएँ)
  - \`QA-TRI-003\`: Heights & Distances (ऊँचाई और दूरी)
- **Data & Statistics (\`डेटा और सांख्यिकी\`) — 1 Topic**:
  - \`QA-DI-001\`: Data Interpretation & Statistics (डेटा व्याख्या और सांख्यिकी)

---

### 2. Verbal Reasoning (\`VR\`) — 3 Chapters · 10 Topics (Text-Based Only)

- **Verbal Reasoning (\`भाषिक तर्कशक्ति\`) — 5 Topics**:
  - \`VR-VER-001\`: Analogy & Classification (सादृश्यता और वर्गीकरण)
  - \`VR-VER-002\`: Series Completion (Alphabet & Number) (श्रृंखला पूर्णता (वर्णमाला और संख्या))
  - \`VR-VER-003\`: Coding-Decoding (कोडिंग-डिकोडिंग)
  - \`VR-VER-004\`: Blood Relations (रक्त संबंध)
  - \`VR-VER-005\`: Direction & Distance (दिशा और दूरी)
- **Logical & Analytical Reasoning (\`तार्किक एवं विश्लेषणात्मक तर्कशक्ति\`) — 4 Topics**:
  - \`VR-LOG-001\`: Syllogism & Statements (न्याय निगमन और कथन)
  - \`VR-LOG-002\`: Order, Ranking & Comparison (क्रम, रैंकिंग और तुलना)
  - \`VR-LOG-003\`: Clock & Calendar (घड़ी और कैलेंडर)
  - \`VR-LOG-004\`: Mathematical Operations & Inequalities (गणितीय संक्रियाएँ और असमानताएँ)
- **Puzzles & Seating (\`पहेलियाँ एवं बैठक व्यवस्था\`) — 1 Topic**:
  - \`VR-PUZ-001\`: Seating Arrangement & Puzzles (बैठक व्यवस्था और पहेलियाँ)

---

### 3. English (\`EN\`) — 3 Chapters · 6 Topics

- **Grammar (\`व्याकरण\`) — 3 Topics**:
  - \`EN-GRM-001\`: Grammar & Error Spotting (व्याकरण और त्रुटि पहचान)
  - \`EN-GRM-002\`: Active-Passive Voice (कर्तृवाच्य और कर्मवाच्य (Active-Passive))
  - \`EN-GRM-003\`: Direct-Indirect Narration (प्रत्यक्ष और अप्रत्यक्ष कथन (Narration))
- **Vocabulary (\`शब्द संपदा\`) — 2 Topics**:
  - \`EN-VOC-001\`: Vocabulary (Synonyms & Antonyms) (शब्द संपदा (पर्यायवाची और विलोम))
  - \`EN-VOC-002\`: Idioms, Phrases & One-Word Substitution (मुहावरे, लोकोक्तियाँ और अनेक शब्दों के लिए एक शब्द)
- **Reading & Usage (\`पठन एवं वाक्य प्रयोग\`) — 1 Topic**:
  - \`EN-REA-001\`: Reading Comprehension & Sentence Improvement (अपठित गद्यांश एवं वाक्य सुधार)

---

### 4. General Awareness (\`GA\`) — 6 Chapters · 6 Topics

- \`GA-POL-001\`: Indian Polity & Constitution (भारतीय राजव्यवस्था और संविधान)
- \`GA-HGE-001\`: Indian History, Culture & National Movement (भारतीय इतिहास, संस्कृति और राष्ट्रीय आंदोलन)
- \`GA-ECO-001\`: Economy, Banking & Financial Awareness (अर्थव्यवस्था, बैंकिंग और वित्तीय जागरूकता)
- \`GA-HIS-001\`: General Science (Physics, Chemistry, Biology) (सामान्य विज्ञान (भौतिकी, रसायन, जीवविज्ञान))
- \`GA-GEO-001\`: Geography & Environment (भूगोल और पर्यावरण)
- \`GA-STA-001\`: Static GK, Awards, Books, Sports & Current Events (स्टैटिक जीके, पुरस्कार, पुस्तकें, खेल और समसामयिकी)

---

### 5. Professional Knowledge (\`PK\`) — 2 Chapters · 2 Topics (IT Officer Specialist Scope)

- \`PK-IT-001\`: DBMS, Software Engineering & Data Structures (डीबीएमएस, सॉफ़्टवेयर इंजीनियरिंग और डेटा स्ट्रक्चर) — \`IBPS_SO_IT, SBI_SO_IT\`
- \`PK-IT-002\`: Operating Systems & Computer Networks (ऑपरेटिंग सिस्टम और कंप्यूटर नेटवर्क) — \`IBPS_SO_IT, SBI_SO_IT\`

---

### 6. Speed Maths (\`SM\`) — 3 Chapters · 4 Topics

- \`SM-CAL-001\`: Mental Addition, Subtraction & Multiplication Tricks (मानसिक जोड़, घटाव और गुणा ट्रिक्स)
- \`SM-CAL-002\`: Vedic Speed Division, Digital Sum & Fraction-Percentage Tables (वैदिक भाग, डिजिटल सम और भिन्न-प्रतिशत सारणी)
- \`SM-SER-001\`: Missing & Wrong Number Series (लुप्त और गलत संख्या श्रृंखला)
- \`SM-ROOT-001\`: Squares, Cubes, Roots & Quadratic Sign Comparison (वर्ग, घन, मूल और द्विघात चिह्न तुलना)

---

### 7. Computer Knowledge (\`CK\`) — 4 Chapters · 4 Topics

- \`CK-HW-001\`: Computer Hardware, Memory & Number Systems (कंप्यूटर हार्डवेयर, मेमोरी और संख्या प्रणाली)
- \`CK-NET-001\`: Operating Systems, MS Office & Keyboard Shortcuts (ऑपरेटिंग सिस्टम, एमएस ऑफिस और कीबोर्ड शॉर्टकट)
- \`CK-OFF-001\`: Networking, Internet, Protocols & DBMS Basics (नेटवर्किंग, इंटरनेट, प्रोटोकॉल और डीबीएमएस)
- \`CK-EMG-001\`: Cyber Security, Malware & Digital Governance (साइबर सुरक्षा, मैलवेयर और डिजिटल गवर्नेंस)

---

## Section B — Topic-Code Conventions

1. **Format**: \`<SUBJECT_CODE>-<CHAPTER_CODE>-<SEQUENCE>\` (e.g., \`VR-VER-001\`, \`QA-ARI-005\`, \`PK-IT-001\`).
2. **Permanent & Immutable**: Once assigned, a \`topic_code\` never changes, even if topic titles are edited.
3. **Never Shown to Students**: \`topic_code\` is strictly for Admin Center, database linkage, and CSV/JSON imports.

---

## Section C — Administrator Question-Upload Instructions

1. Select **Subject → Chapter → Topic** in **Admin Center → Question Import** to view and copy the target \`topic_code\`.
2. Download the pre-filled **Bilingual CSV Template** or **Bilingual JSON Template**.
3. Populate English (\`en\`) and Hindi (\`hi\`) question statements, 4 options (\`A\`, \`B\`, \`C\`, \`D\`), single correct option (\`A\`/\`B\`/\`C\`/\`D\`), and bilingual explanations.
4. Click **Validate & Generate Preview** to verify all 11 validation rules before saving as Draft or Publishing.

---

## Section D — Supported CSV & JSON Formats

- **CSV Header (19 columns)**:
  \`question_id,topic_code,question_type,difficulty,exam_codes,question_en,question_hi,option_a_en,option_a_hi,option_b_en,option_b_hi,option_c_en,option_c_hi,option_d_en,option_d_hi,correct_option,explanation_en,explanation_hi,status\`
- **JSON Structure**: Array of objects with \`question_id\`, \`topic_code\`, \`question_type: "single_correct_mcq"\`, \`difficulty\`, \`exam_codes: string[]\`, \`question: { en, hi }\`, \`options: { A: { en, hi }, B: { en, hi }, C: { en, hi }, D: { en, hi } }\`, \`correct_option: "A"|"B"|"C"|"D"\`, \`explanation: { en, hi }\`, and \`status: "published"|"draft"\`.
`;
