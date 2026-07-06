const gradePoints = {

"A+":10,
"A":9,
"B+":8,
"B":7,
"C":6,
"D":5,
"F":0

};

function addSubject(){

let table=document.getElementById("subjectTable");

let row=table.insertRow();

row.innerHTML=`

<td><input placeholder="Subject"></td>

<td><input type="number" class="credit"></td>

<td>

<select class="grade">

<option>A+</option>
<option>A</option>
<option>B+</option>
<option>B</option>
<option>C</option>
<option>D</option>
<option>F</option>

</select>

</td>

<td>

<button onclick="this.parentElement.parentElement.remove()">

X

</button>

</td>

`;

}

addSubject();

function calculateGPA(){

let credits=document.querySelectorAll(".credit");

let grades=document.querySelectorAll(".grade");

let totalCredits=0;

let totalPoints=0;

for(let i=0;i<credits.length;i++){

let c=Number(credits[i].value);

let g=gradePoints[grades[i].value];

totalCredits+=c;

totalPoints+=c*g;

}

let gpa=0;

if(totalCredits>0){

gpa=totalPoints/totalCredits;

}

document.getElementById("gpaResult").innerHTML=gpa.toFixed(2);

}

function calculateCGPA(){

calculateGPA();

let previousCredits=Number(document.getElementById("previousCredits").value);

let previousCGPA=Number(document.getElementById("previousCGPA").value);

let currentCredits=0;

let currentPoints=0;

let credits=document.querySelectorAll(".credit");

let grades=document.querySelectorAll(".grade");

for(let i=0;i<credits.length;i++){

let c=Number(credits[i].value);

currentCredits+=c;

currentPoints+=c*gradePoints[grades[i].value];

}

let totalCredits=previousCredits+currentCredits;

let totalPoints=(previousCredits*previousCGPA)+currentPoints;

let cgpa=totalPoints/totalCredits;

document.getElementById("cgpaResult").innerHTML=cgpa.toFixed(2);

}

function simulateCGPA(){

calculateCGPA();

let currentCGPA=Number(document.getElementById("cgpaResult").innerHTML);

let previousCredits=Number(document.getElementById("previousCredits").value);

let currentCredits=0;

document.querySelectorAll(".credit").forEach(c=>{

currentCredits+=Number(c.value);

});

let futureCredits=Number(document.getElementById("futureCredits").value);

let futureGPA=Number(document.getElementById("futureGPA").value);

let totalCredits=previousCredits+currentCredits+futureCredits;

let totalPoints=(currentCGPA*(previousCredits+currentCredits))
+(futureCredits*futureGPA);

let graduationCGPA=totalPoints/totalCredits;

document.getElementById("futureResult").innerHTML=graduationCGPA.toFixed(2);

}