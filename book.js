const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const bookSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    image: {
        url: String,
        filename: String,
    },
    author: {
        type: String,
    },
    price: {
        type: Number,
        default: 0,
    },
    description: String,
    readerR: {
        type: String,
        default: "N/A",
    },
    genere: [String],
    location: {
        type: String,
        required: true,
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    geometry: {
        type: {
            type: String,
            enum: ['Point'],
            required: true,
        },
        coordinates: {
            type: [Number],
            required: true,
        }
    }  
});
const Book = mongoose.model("Book", bookSchema);
module.exports = Book;