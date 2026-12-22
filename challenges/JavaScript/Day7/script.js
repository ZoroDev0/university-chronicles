// You have write the JavaScript function to display the currency rate for given currency code from the input.
// Your app will make a GET request to the API 'https://api.exchangerate-api.com/v4/latest/USD' to fetch the latest exchange rate for USD. The fetched data will be in JSON format.Your task is to display the conversion rate for the currency entered by the user in the #currencyInput field.

async function getCurrency(event){
    event.preventDefault();
    const currencyCode = document.getElementById('currencyInput').value.toUpperCase();
    // console.log(currencyCode);
    const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
    //console.log(res);
    const data = await res.json();
    // console.log(data);
    const rate = data.rates[currencyCode];
    const result = document.getElementById('results');
    if(rate){
        result.innerHTML = `1 USD = ${rate} ${currencyCode}`;
    }
    else{
        result.innerHTML = `Currency code not found. Please enter a valid currency code.`;
    }
}