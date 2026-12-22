// My code 
function convertDigitsToAskedBase(digits, baseA, baseB) {
  let value = 0;
  for (let i = 0; i < digits.length; i++) {
    value = value * baseA + digits[i];
  }

  if (value === 0) return [0];

  let result = [];
  while (value > 0) {
    result.unshift(value % baseB);
    value = Math.floor(value / baseB);
  }

  return result;
}

// To Prove Radd that For loop can be used instead of while loop
function convertDigitsToAskedBase(digits, baseA, baseB) {

  let value = 0;
  for (let i = 0; i < digits.length; i++) {
    value = value * baseA + digits[i];
  }

  if (value === 0) return [0];

  let result = [];
  for (; value > 0; value = Math.floor(value / baseB)) {
    result.unshift(value % baseB);
  }

  return result;
}

console.log(convertDigitsToAskedBase([1, 0, 1], 2, 10));

// ChatGPT's Expression : (((d0​)×a+d1​)×a+d2​)