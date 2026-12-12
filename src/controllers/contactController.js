const controller = {
    renderContact: (req, res) => {
        const user = req.session.userLogin || null;

        res.render('contact', {
            title: 'contact',
            user: user
        })
    }
}


module.exports = controller;