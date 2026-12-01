if (process.env.NODE_ENV != "production") {
    require('dotenv').config();
}

const express = require('express');
const app = express();
const mongoose = require('mongoose');
const Path = require('path');
const Book = require("./book.js");
const ejsMate = require("ejs-mate");
const methodOverride = require("method-override");
const ExpressError = require("./ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const cookieParser = require("cookie-parser");
const flash = require("connect-flash");
const User = require("./user.js");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const user = require("./routes/user.js");
const { isLoggedIn, isOwner } = require("./middleware.js");
const multer = require("multer");
const { cloudinary, storage } = require("./cloudConfig.js");
const upload = multer({ storage });
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });
const dbUrl = process.env.ATLASDB_URL;

app.set("views", Path.join(__dirname, "views"));
app.use(methodOverride("_method"));
app.set("view engine", "ejs");
app.engine("ejs", ejsMate);
app.use(express.static(Path.join(__dirname, "/public")));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.SECRET));
const store = MongoStore.create({
    mongoUrl: dbUrl,
    crypto: {
        secret: process.env.SECRET,
    },
    touchAfter: 24 * 3600,
});
store.on("error", (err)=>{
    console.log("ERROR in MONGO SESSION STORE", err);
});

app.use(session({
    store: store,
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
}));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    next();
});

main()
    .then(() => {
        console.log("Connection is successful");
    })
    .catch((err) => {
        console.log(err);
    });
async function main() {
    await mongoose.connect(dbUrl);
};

function wrapAsync(fn) {
    return function (req, res, next) {
        fn(req, res, next).catch((err) =>
            next(err));
    }
};

app.get("/", (req, res) => {
    res.redirect("/books");
});

app.get("/books", wrapAsync(async (req, res) => {
    let { genere } = req.query;
    let filter = {};

    if (genere) {
        filter.genere = "#" + genere.replace(/-/g, " ");
    }

    const allBooks = await Book.find(filter);
    res.render("index.ejs", { allBooks });
}));

//Create Route
app.get("/books/new",
    isLoggedIn,
    async (req, res) => {
        res.render("new.ejs");
    });
app.post("/books",
    isLoggedIn,
    upload.single('image'),
    wrapAsync(async (req, res) => {
        let { title, image, author, price, description, readerR, genere, location } = req.body;
        let response = await geocodingClient.forwardGeocode({
            query: location,
            limit: 1,
        }).send();
        let url = req.file.path;
        let filename = req.file.filename;
        // console.log(url, "---", filename);
        let newBook = new Book({
            title: title,
            image: image,
            author: author,
            price: price,
            description: description,
            readerR: readerR,
            genere: genere,
            location: location,
        });
        newBook.owner = req.user._id;
        newBook.image = { url, filename },
            newBook.geometry = response.body.features[0].geometry;
        let savedBook = await newBook.save();
        // console.log(savedBook);
        req.flash("success", "You added a new Book!");
        res.redirect("/books");
    }));

//View Route
app.get("/books/:id", wrapAsync(async (req, res) => {
    let { id } = req.params;
    let book = await Book.findById(id).populate("owner");
    if (!book) {
        req.flash("error", "May be this book is sold or deleted by User!");
        return res.redirect("/books");
    }
    res.render("view.ejs", { book });
}));

//Edit Route
app.get("/books/:id/edit",
    wrapAsync(async (req, res) => {
        let { id } = req.params;
        let book = await Book.findById(id);
        if (!book) {
            req.flash("error", "May be this book is sold or deleted by User!");
            return res.redirect("/books");
        }
        res.render("edit.ejs", { book });
    }));

app.patch("/books/:id",
    isLoggedIn,
    isOwner,
    upload.single('image'),
    wrapAsync(async (req, res) => {
        let { id } = req.params;
        let listing = await Book.findByIdAndUpdate(id, { ...req.body.listing });
        if (typeof req.file !== "undefined") {
            let url = req.file.path;
            let filename = req.file.filename;
            listing.image = { url, filename };
            await listing.save();
            // console.log(listing.geometry);
        }
        req.flash("success", "Your book info. is updated now!");
        res.redirect(`/books/${id}`);
    }));

//Delete Route
app.delete("/books/:id", isLoggedIn, isOwner, wrapAsync(async (req, res) => {
    let { id } = req.params;
    await Book.findByIdAndDelete(id);
    req.flash("success", "You deleted the listing!");
    res.redirect("/books");
}));

app.use("/", user);

app.all("/{*splat}", (req, res, next) => {
    next(new ExpressError(404, "Page not found"));
});

app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }
    let { status = 500, message = "Error Caught" } = err;
    res.status(status).send(message);
});

app.listen(3000, () => {
    console.log("server is listening on port 3000");
});