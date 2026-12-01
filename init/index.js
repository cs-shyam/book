const initData = require("./data.js");
const mongoose = require("mongoose");
const Book = require("../book.js");

main()
    .then(() => {
        console.log("things Done")
    })
    .catch((err) => {
        console.log(err);
    });

async function main() {
    await mongoose.connect("mongodb://127.0.0.1:27017/bookmiljayegi");
}
const insertingDB = async () => {
    await Book.deleteMany({});
    initData.data = initData.data.map((obj) => ({ ...obj, owner: "6aeb4c623cf80d35e0791cb9" }));
    await Book.insertMany(initData.data);
    console.log("Data was intialized");
}
insertingDB();