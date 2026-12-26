function validateForm(){
    //console.log(document.getElementById("firstName").value);
    //console.log(document.getElementById("lastName").value);
    //console.log(document.getElementById("emailId").value);
    //console.log(document.getElementById("password").value)
    const userData = {
        firstName: document.getElementById("firstName").value,
        lastName: document.getElementById("lastName").value,
        emailId: document.getElementById("emailId").value,
        password: document.getElementById("password").value
    }
    console.log(userData)

    const response = fetch("http://localhost:3000/register", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify(userData)
});

    const result = response.json;

    console.log(result)
    //alert("Form submited successfully")
    return false
}

