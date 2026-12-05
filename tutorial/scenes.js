const SCENES = [
  { t: 'Welcome to Sunny College', svg: () => `${SKY}
    <g class="pop"><rect x="150" y="90" width="300" height="210" rx="14" fill="#fff" stroke="#EBDDE6" stroke-width="4"/><path d="M130 100l170-60 170 60z" fill="#C9B6F2"/><text x="300" y="130" text-anchor="middle" font-family="Fredoka" font-size="20" fill="#2e1f55">Sunny College</text>
    ${[0,1,2,3].map(i=>`<rect x="${180+i*62}" y="150" width="44" height="60" rx="6" fill="#EEE7FD"/>`).join('')}<rect x="270" y="230" width="60" height="70" rx="8" fill="#FDE1EB"/></g>
    <g class="slideR" style="animation-delay:.8s" font-family="Fredoka" font-size="14"><rect x="20" y="40" width="150" height="40" rx="14" fill="#E3F7EF"/><text x="95" y="65" text-anchor="middle">Dept. of Computing</text>
    <rect x="430" y="40" width="150" height="40" rx="14" fill="#FFF6D6"/><text x="505" y="65" text-anchor="middle">Dept. of Business</text></g>
    <g class="pop" style="animation-delay:1.4s"><text x="300" y="335" text-anchor="middle" font-family="Nunito" font-size="15" fill="#7D6886">each department: code · name</text></g>`,
    html: `<p><b>PRACTICE QUESTION</b> (not your lab answer). Sunny College has several <b>departments</b>. Each department has a code and a name.</p>` },
  { t: 'Lecturers join a department', svg: () => `${SKY}
    ${PERSON(140, 280, '#C9B6F2', 'slideL')}${PERSON(220, 290, '#A8E3CF', 'slideL', .3)}${PERSON(300, 280, '#FFC7A8', 'slideL', .6)}
    <g class="pop" style="animation-delay:1s"><rect x="380" y="150" width="190" height="150" rx="16" fill="#fff" stroke="#EBDDE6" stroke-width="3"/><text x="475" y="180" text-anchor="middle" font-family="Fredoka" font-size="16" fill="#D6668E">Lecturer card</text>
    <g font-family="Nunito" font-size="13" fill="#7D6886"><text x="398" y="210">lecturer ID</text><text x="398" y="232">name</text><text x="398" y="254">email</text></g><text x="475" y="285" text-anchor="middle" font-family="Fredoka" font-size="12" fill="#2F9C77">works in exactly one dept.</text></g>`,
    html: `<p>Each <b>lecturer</b> has a lecturer ID, name and email. Each department employs one or many lecturers, and each lecturer works in exactly one department.</p>` },
  { t: 'Lecturers teach courses', svg: () => `${SKY}
    ${PERSON(120, 300, '#C9B6F2', 'pop')}
    <g class="fly" style="animation-delay:.6s"><rect x="220" y="140" width="130" height="60" rx="12" fill="#FFF6D6" stroke="#FFE59E" stroke-width="3"/><text x="285" y="176" text-anchor="middle" font-family="Fredoka" font-size="15">DAT20103</text></g>
    <g class="fly" style="animation-delay:1.2s"><rect x="240" y="220" width="130" height="60" rx="12" fill="#E3F7EF" stroke="#A8E3CF" stroke-width="3"/><text x="305" y="256" text-anchor="middle" font-family="Fredoka" font-size="15">CSC10203</text></g>
    <g class="pop" style="animation-delay:1.8s"><rect x="400" y="140" width="180" height="120" rx="16" fill="#fff" stroke="#EBDDE6" stroke-width="3"/><g font-family="Nunito" font-size="13" fill="#7D6886"><text x="415" y="170">course code · name</text><text x="415" y="194">credit hours</text><text x="415" y="224">one lecturer per course</text><text x="415" y="246">a lecturer: none or many</text></g></g>`,
    html: `<p>Each <b>course</b> has a course code, course name and credit hours. Each course is taught by exactly one lecturer. A lecturer may teach one or many courses, or none at all.</p>` },
  { t: 'Students enrol and get marks', svg: () => `${SKY}
    ${PERSON(90, 300, '#FFC7A8', 'slideL')}${PERSON(150, 320, '#A8E3CF', 'slideL', .2)}${PERSON(210, 300, '#FFE59E', 'slideL', .4)}
    <path class="dash" d="M230 260Q320 200 400 190" stroke="#D6668E" stroke-width="3" fill="none"/>
    <g class="pop" style="animation-delay:1s"><rect x="390" y="120" width="190" height="200" rx="16" fill="#fff" stroke="#EBDDE6" stroke-width="3"/><text x="485" y="150" text-anchor="middle" font-family="Fredoka" font-size="16" fill="#D6668E">Result slip</text>
    <g font-family="Nunito" font-size="13" fill="#7D6886"><text x="405" y="182">DAT20103  mark 78  A-</text><text x="405" y="206">CSC10203  mark 65  B</text><text x="405" y="230">MAT10103  mark 82  A</text></g><text x="485" y="290" text-anchor="middle" font-family="Fredoka" font-size="12" fill="#2F9C77">one mark + grade per course</text></g>`,
    html: `<p>Each <b>student</b> has a matric number, name and programme. Each student enrols in one or many courses, and each course may have many students or none.</p><p>For every course a student enrols in, the college records the student's <b>mark</b> and <b>grade</b> for that course.</p>` },
  { t: 'Advisors and phone numbers', svg: () => `${SKY}
    ${PERSON(160, 280, '#C9B6F2', 'pop')}<path class="pulse" d="M160 205l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#FFD24D"/>
    ${PERSON(300, 310, '#FFC7A8', 'pop', .5)}${PERSON(370, 310, '#A8E3CF', 'pop', .7)}
    <g stroke="#D6668E" stroke-width="2.5" fill="none"><path class="dash" d="M180 260L290 280"/><path class="dash" d="M185 255L360 280"/></g>
    <g class="pop" style="animation-delay:1.4s" font-family="Fredoka" font-size="12"><rect x="400" y="140" width="120" height="26" rx="13" fill="#EEE7FD"/><text x="460" y="158" text-anchor="middle">012-3456789</text><rect x="400" y="174" width="120" height="26" rx="13" fill="#E3F7EF"/><text x="460" y="192" text-anchor="middle">019-8765432</text><text x="400" y="225" font-family="Nunito" font-size="13" fill="#7D6886">a student can have many phones</text></g>`,
    html: `<p>Each student has exactly one lecturer as their <b>academic advisor</b>. A lecturer may advise one or many students, or none.</p><p>A student may have <b>more than one phone number</b>.</p>` }
];
