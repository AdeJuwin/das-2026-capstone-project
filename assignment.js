// let students = [
//     {name: "Ada", score: 78},
//     {name: "John", score: 45},
//     {name: "Mary", score: 62},
// ]

// for(let i=0; i<students.length; i++){
//     console.log(students[i].name + students[i].score)
//     if(students[i].score >= 50){
//         console.log(`Exam passed with ${students[i].score}`)
//     };
// };

let score = [36, 10, 20, 30, 23, 5, 34];
// console.log(score)

// for( let i = 0; i>score.length; i++){
//     // for( let j = 0; j>score.length; j++){
//     //     console.log(score[i])
//     // }
//     console.log(score[i])
// };

for(let i = 0; i < score.length -1; i++){
    for(let j = 0; j < score.length -1; j++){
       if(score[j] > score[j+1]){
        let temp = score[j];
        score[j] = score[j+1];
        score[j+1] = temp;
       }
    }
   
}
console.log(score);