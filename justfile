hooks:
    uvx prek install

check:
    node --check docs/app.js
    node --check docs/desk.js
    node --check docs/resize.js
    node --check docs/notes.js
    node --check docs/catalog.js
    test -f docs/index.html
