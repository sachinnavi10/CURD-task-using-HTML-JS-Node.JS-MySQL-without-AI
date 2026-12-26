const express = require("express");
const mySql = require("mySql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = mySql.createConnection({
    post: "localhost",
    user: "root",
    password: "",
    database: "crud task"
});

db.connect((error) => {
    if (error) throw error;

    console.log("Connected to MySQL");
});

app.post("/register", (request, response) => {
    // console.log("User Data - NodeJS", request.body)
    const {firstName, lastName, emailId, password} = request.body;
// console.log("User Data - Individual", firstName)
    const insSql = "INSERT INTO users (firstName, lastName, emailId, password) VALUES(?,?,?,?)";

    db.query(insSql, [firstName, lastName, emailId, password], (error, result) => {
        if (error) {
            console.error(error);
            return result.json({message: "Database error"})
        } 
        
        response.json({message: "user regestered successfuly"})
    });

});


app.listen(3000, () => {
    console.log("server running on http://localhost:3000");
})