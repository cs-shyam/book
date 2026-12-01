const Book = require("./book");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be logged in before access the things!");
        return res.redirect("/login");
    }
    next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
};

module.exports.isOwner = async (req, res, next) => {
    let {id} = req.params;
    let book = await Book.findById(id);
    if(!book.owner._id.equals(res.locals.currUser._id)){
        req.flash("error", "You don't have permission to make changes");
        return res.redirect(`/books/${id}`);
    }
    next();
}