const express = require("express");
const User = require("../user");
const app = express();
const passport = require("passport");
const { saveRedirectUrl } = require("../middleware.js");

function wrapAsync(fn) {
    return function (req, res, next) {
        fn(req, res, next).catch((err) =>
            next(err));
    }
};

app.get("/signup", (req, res) => {
    res.render("./users/signup.ejs");
});

app.post("/signup", wrapAsync(async (req, res, next) => {
    try {
        let { username, password, email } = req.body;
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);
        console.log(registeredUser);
        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }
            req.flash("success", "Welcome to Bookmiljayegi");
            res.redirect("/books");
        });
    } catch (e) {
        req.flash("error", e.message);
        res.redirect("/signup");
    }
}));

app.get("/login", (req, res) => {
    res.render("./users/login.ejs");
});

app.post("/login",
    saveRedirectUrl,
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: true,
    }),
    async (req, res) => {
        req.flash("success", "Welcome back to Bookmiljayegi");
        let redirectUrl = res.locals.redirectUrl || "/books";
        res.redirect(redirectUrl);
    });

app.get("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "You are logged out.");
        res.redirect("/books");
    })
})

module.exports = app;