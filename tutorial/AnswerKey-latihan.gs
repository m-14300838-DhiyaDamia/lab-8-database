/* PRACTICE / TUTORIAL KEY – Sunny College (not Lab 8) */
var ANSWER_KEY = {
  marking: {
    entities:      { label: 'Entities',                                   perItem: 0.5, group: 'erd' },
    composite:     { label: 'Composite entities (from M:N)',              perItem: 1,   group: 'erd' },
    attributes:    { label: 'Attributes (incl. parent keys on composites)', perItem: 0.5, group: 'erd' },
    relationships: { label: 'Relationships (correct pair)',               perItem: 0.5, group: 'erd' },
    cardinality:   { label: 'Cardinality of relationships',               perItem: 0.5, group: 'erd' },
    optional:      { label: 'Optional participation (circles)',           perItem: 0.1, group: 'erd' },
    schemaCols:    { label: 'Schema tables: correct columns',             perItem: 0.5, group: 'schema' },
    schemaKeys:    { label: 'Schema tables: correct PK and FK',           perItem: 0.5, group: 'schema' },
    justify:       { label: 'Foreign key justifications',                 perItem: 0.5, group: 'schema', count: 2 },
    explain:       { label: 'Explain-your-choice answers',                perItem: 0.5, group: 'erd', count: 2 }
  },
  strictAttributes: true, penaliseExtras: true, schemaRequireFK: true,
  compositeMN: 'half',  // M:N as a composite entity: full mark; plain M:N diamond: half (see AnswerKey.gs)
  entities: {
    DEPARTMENT: { attrs: ['dept_code', 'dept_name'], key: ['dept_code'] },
    LECTURER:   { attrs: ['lecturer_id', 'name', 'email'], key: ['lecturer_id'] },
    COURSE:     { attrs: ['course_code', 'course_name', 'credit_hour'], key: ['course_code'] },
    STUDENT:    { attrs: ['matric_no', 'name', 'programme', 'phone'], key: ['matric_no'], multi: ['phone'] }
  },
  relationships: [
    { a: 'DEPARTMENT', b: 'LECTURER', name: 'employs',  card: [['1', 'M']], partA: ['T'], partB: ['T'] },
    { a: 'LECTURER',   b: 'COURSE',   name: 'teaches',  card: [['1', 'M']], partA: ['P'], partB: ['T'] },
    { a: 'LECTURER',   b: 'STUDENT',  name: 'advises',  card: [['1', 'M']], partA: ['P'], partB: ['T'] },
    { a: 'STUDENT',    b: 'COURSE',   name: 'enrols',   composite: 'ENROLMENT', card: [['M', 'M']], partA: ['T'], partB: ['P'], attrs: ['mark', 'grade'] }
  ],
  schema: [
    { name: 'DEPARTMENT',    cols: ['dept_code', 'dept_name'], pk: ['dept_code'], fk: [] },
    { name: 'LECTURER',      cols: ['lecturer_id', 'name', 'email', 'dept_code'], pk: ['lecturer_id'], fk: ['dept_code'] },
    { name: 'COURSE',        cols: ['course_code', 'course_name', 'credit_hour', 'lecturer_id'], pk: ['course_code'], fk: ['lecturer_id'] },
    { name: 'STUDENT',       cols: ['matric_no', 'name', 'programme', 'advisor_id'], pk: ['matric_no'], fk: ['advisor_id'] },
    { name: 'ENROLMENT',     cols: ['matric_no', 'course_code', 'mark', 'grade'], pk: ['matric_no', 'course_code'], fk: ['matric_no', 'course_code'] },
    { name: 'STUDENT_PHONE', cols: ['matric_no', 'phone'], pk: ['matric_no', 'phone'], fk: ['matric_no'] }
  ],
  schemaVariants: [],
  wrongEntityHints: {
    ENROLMENT: 'Enrolment is the M:N relationship between STUDENT and COURSE (with mark and grade on the diamond), not an entity in the ERD.',
    MARK:      'mark is an attribute of the enrols relationship.',
    PHONE:     'phone is a multivalued attribute of STUDENT (double oval).',
    CLASSROOM: 'Classrooms are not described in the scenario.',
    SEMESTER:  'Semesters are not described in the scenario.'
  },
  fkRefs: { advisor_id: 'LECTURER' },
  modelLayout: {
    entities: { DEPARTMENT: [260, 260], LECTURER: [860, 260], COURSE: [1460, 640], STUDENT: [860, 900] },
    relationships: { 'DEPARTMENT|LECTURER': [560, 260], 'LECTURER|COURSE': [1160, 450], 'LECTURER|STUDENT': [860, 580], 'STUDENT|COURSE': [1160, 900] }
  }
};
