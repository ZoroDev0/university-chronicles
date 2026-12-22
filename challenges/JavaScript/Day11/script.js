// function isPrime(startNum, endNum) {
//     numbers = [];
//     for(let i = startNum;i <= endNum; i++)  {
//         let isPrime = true;
//         for(let j = 2; j <= Math.sqrt(i); j++) {
//             if(i % j === 0){
//                 isPrime = false;
//                 break;
//             }
//         }
//         if(isPrime && i > 1) {
//             numbers.push(i);
//         }
//     }
//     return numbers;
// }
// console.log(isPrime(2, 6));

/* function isPrime(startNum = 2, endNum){
    const prime = [];
    for(let i = startNum; i <= endNum; i++){
        prime.push(checkPrime(i));
    }
    return prime.filter(num => num !== null);
}
function checkPrime(num){
    for(let i = 2; i <= Math.sqrt(num); i++){
        if(num % i === 0){
            return null;
        }
    }
    return num > 1 ? num : null;
}
console.log(isPrime(2, 6)); */

function isPrime(startNum = 2, endNum) {
    const prime = [];
    for (let i = startNum; i <= endNum; i++) {
        prime.push(i);
    }

    let x = 2;

    while (prime.length > 0) {
        prime.filter((y) => {
            prime = y % x !== 0;
        });
    }

    console.log(isPrime(10));

}
