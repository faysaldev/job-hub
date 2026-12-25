/** Four ready-made badge tests. In each question the first answer is the right one; people see the answers in random order. */
const q = (text, ...options) => ({ text, options, correct: 0 });
const test = (title, skill, description, questions) => ({ title, skill, description, questions, questionsPerAttempt: 8, timeLimitMinutes: 15, passPercent: 70 });

module.exports = [
  test('JavaScript basics', 'JavaScript', 'Variables, arrays, functions and promises.', [
    q('Which keyword declares a variable that cannot be assigned again?', 'const', 'let', 'var', 'static'),
    q('What does [1, 2, 3].map((n) => n * 2) return?', '[2, 4, 6]', '[1, 2, 3]', '6', 'undefined'),
    q('What is the result of typeof null?', '"object"', '"null"', '"undefined"', '"number"'),
    q('Which comparison checks both the value and the type?', '===', '==', '=', '!='),
    q('What does an async function always return?', 'A promise', 'An array', 'A callback', 'undefined'),
    q('Which method adds an item to the end of an array?', 'push', 'shift', 'unshift', 'pop'),
    q('What does JSON.parse do?', 'Turns JSON text into a value', 'Turns a value into JSON text', 'Checks a file on the server', 'Sorts the keys of an object'),
    q('What does the ?? operator return when its left side is null?', 'Its right side', 'null', 'false', 'An error'),
    q('Which value is falsy?', '0', '"0"', '[]', '{}'),
    q('What does Array.prototype.filter return?', 'A new array with the items that pass the check', 'The first item that passes the check', 'true or false', 'The same array with items removed'),
  ]),
  test('HTML and CSS basics', 'HTML & CSS', 'Page structure, accessible markup and layout.', [
    q('Which element holds the main content of a page?', '<main>', '<section>', '<div>', '<aside>'),
    q('What is the alt attribute of an image for?', 'Describing the image to people who cannot see it', 'Setting the size of the image', 'Loading a second image', 'Adding a border'),
    q('Which element should be used for something that runs an action on the page?', '<button>', '<a>', '<span>', '<div>'),
    q('Which CSS property sets the space inside an element, between its border and its content?', 'padding', 'margin', 'gap', 'outline'),
    q('Which declaration lays out children in a row by default?', 'display: flex', 'display: block', 'display: inline', 'display: none'),
    q('Which selector matches an element with the class "card"?', '.card', '#card', 'card', '*card'),
    q('What connects a <label> to an input?', 'Its for attribute, matching the id of the input', 'Its name attribute', 'Its class attribute', 'Its title attribute'),
    q('What does box-sizing: border-box change?', 'The width includes padding and border', 'The element gets a border', 'The margin is removed', 'The element becomes a flex item'),
    q('Which unit is relative to the font size of the root element?', 'rem', 'px', 'vh', 'pt'),
    q('What does a media query let you do?', 'Apply styles only when conditions such as the screen width are met', 'Play a video in the background', 'Load data from a server', 'Compress images'),
  ]),
  test('SQL basics', 'SQL', 'Reading, joining and grouping data.', [
    q('Which clause filters rows before they are grouped?', 'WHERE', 'HAVING', 'ORDER BY', 'LIMIT'),
    q('Which join keeps every row of the left table, even without a match?', 'LEFT JOIN', 'INNER JOIN', 'CROSS JOIN', 'SELF JOIN'),
    q('What does COUNT(*) return?', 'The number of rows', 'The number of columns', 'The sum of the first column', 'The highest value'),
    q('How do you find rows where the email column has no value?', 'WHERE email IS NULL', 'WHERE email = NULL', "WHERE email = 'NULL'", 'WHERE NOT email'),
    q('Which clause filters groups by the result of an aggregate function?', 'HAVING', 'WHERE', 'GROUP BY', 'DISTINCT'),
    q('What does a primary key guarantee?', 'Each row can be identified by a unique value', 'The table is sorted by name', 'Every column has an index', 'Rows cannot be deleted'),
    q('Which statement changes existing rows?', 'UPDATE', 'INSERT', 'ALTER', 'CREATE'),
    q('What does SELECT DISTINCT city FROM users return?', 'Each city once', 'Every row of users', 'The most common city', 'The number of cities'),
    q('What happens when you run DELETE FROM orders without a WHERE clause?', 'Every row in orders is deleted', 'Nothing is deleted', 'Only the first row is deleted', 'The table itself is removed'),
    q('How do you sort results from highest to lowest price?', 'ORDER BY price DESC', 'ORDER BY price ASC', 'SORT BY price', 'GROUP BY price DESC'),
  ]),
  test('Spreadsheet basics', 'Excel', 'Formulas, references and summaries in Excel or Google Sheets.', [
    q('What does every formula start with?', '=', '#', '@', ':'),
    q('Which function adds the numbers in cells A1 to A10?', '=SUM(A1:A10)', '=ADD(A1:A10)', '=TOTAL(A1,A10)', '=COUNT(A1:A10)'),
    q('What does the reference $B$2 do when you copy the formula to another cell?', 'It keeps pointing to B2', 'It moves one column', 'It moves one row', 'It turns into text'),
    q('Which function returns one value when a condition is true and another when it is false?', 'IF', 'SUM', 'MATCH', 'LEN'),
    q('Which function counts the cells that meet one condition?', 'COUNTIF', 'COUNT', 'SUMIF', 'AVERAGE'),
    q('What is a pivot table for?', 'Summarising a large list by groups', 'Drawing a border around a table', 'Protecting a sheet with a password', 'Checking spelling'),
    q('What does the error #DIV/0! mean?', 'The formula divides by zero or by an empty cell', 'The column is too narrow', 'The function name is misspelled', 'The file is damaged'),
    q('What does VLOOKUP search for a value in?', 'The first column of a range', 'The last column of a range', 'Every sheet in the file', 'The header row only'),
    q('What does freezing the top row do?', 'Keeps it visible while you scroll', 'Stops anyone from editing it', 'Removes its formulas', 'Sorts the sheet by it'),
    q('Which function joins the text of several cells?', 'CONCAT', 'SPLIT', 'TRIM', 'ROUND'),
  ]),
];
