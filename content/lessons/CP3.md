## Simple
A spreadsheet is a grid of rows and columns for numbers and lists. Each box is a cell with an address such as B2 (column B, row 2). You type data, then write formulas that calculate totals, averages and results. Microsoft Excel and LibreOffice Calc use the same function names.

## Detailed
**Data entry.** Click a cell and type. Enter moves down; Tab moves right. F2 edits the active cell. Drag the small square at the corner of a cell (the fill handle) to copy a formula or continue a series such as 1, 2, 3. Excel saves as .xlsx; Calc saves as .ods. A range is written with a colon: B2:B6 means B2 to B6.

**Formulas.** Every formula starts with an equals sign. Operators: + add, - subtract, * multiply, / divide, ^ power. Example: =B2*C2.

**Worked example.** Marks in B2:B6 are 40, 55, 70, 35, 60.
=SUM(B2:B6) gives 260. =AVERAGE(B2:B6) gives 52. =MAX(B2:B6) gives 70. =MIN(B2:B6) gives 35. =COUNT(B2:B6) gives 5.

**COUNT and COUNTA.** COUNT counts only cells with numbers. COUNTA counts every cell that is not empty, including text.

**COUNTIF and SUMIF.** =COUNTIF(B2:B6,">=50") counts marks of 50 or more; here the answer is 3. =SUMIF(A2:A10,"Pen",C2:C10) adds the values in C2:C10 only for rows where column A says Pen.

**IF.** =IF(B2>=35,"Pass","Fail") shows Pass when B2 is 35 or more, otherwise Fail.

**ROUND.** =ROUND(45.678,1) gives 45.7. The second number is the count of decimal places.

**VLOOKUP.** =VLOOKUP(E2,A2:C10,3,FALSE) searches for the value of E2 in the first column of A2:C10 and returns the value from the 3rd column of the same row. FALSE asks for an exact match. Calc may show semicolons between the parts in place of commas.

**Relative and absolute references.** A relative reference changes when copied: =A1+B1 in C1 becomes =A2+B2 in C2. An absolute reference has dollar signs and does not change: $A$1. A mixed reference fixes one part: $A1 fixes the column, A$1 fixes the row. In Excel, press F4 while typing a reference to add the dollar signs.

**Sorting and filtering.** Sorting changes the order of rows: select the data, then Data > Sort, and choose the column and A to Z or Z to A. Filtering hides rows that do not match: Excel Data > Filter; Calc Data > AutoFilter. Filtered rows are hidden, not deleted.

**Conditional formatting.** It changes the look of a cell by itself when the value meets a rule, for example red fill for marks below 35. Excel: Home > Conditional Formatting > Highlight Cells Rules. Calc: Format > Conditional > Condition.

**Charts.** Select the data with its headings. Excel: Insert tab, Charts group. Calc: Insert > Chart. Column or bar chart: compare items. Line chart: show a trend over time. Pie chart: show the share of each part in one whole. Scatter (XY) chart: show the relation between two sets of numbers.

**Common errors.** #DIV/0! means division by zero. #NAME? means a wrongly spelt function name. #REF! means a deleted cell is referred to. #N/A means a lookup found nothing. A row of # signs means the column is too narrow.

## Key facts
- COUNT counts numbers; COUNTA counts non-empty cells.
- $A$1 is absolute; A1 is relative; $A1 and A$1 are mixed.
- IF(test, value if true, value if false).

## Compare
| Relative reference | Absolute reference |
| --- | --- |
| Written A1 | Written $A$1 |
| Changes when copied | Stays the same when copied |

| Sort | Filter |
| --- | --- |
| Rearranges rows | Hides rows that do not match |

## Mnemonics
- **$** = lock. $A$1 is locked both ways.
- **Pie** = **P**arts of a whole. **L**ine = **L**ong time trend.

## Confusions
- COUNT ignores text; COUNTA does not.
- COUNTIF counts matching cells; SUMIF adds matching values.

## Traps
- "Filtering deletes the hidden rows": false. They return when the filter is cleared.
- "AVERAGE counts blank cells as zero": false. Blank cells are ignored.

## Current link
Confirm the CPT pattern, time and qualifying marks on psc.ap.gov.in for the notification in force. Type each formula on a real computer until you can do it without looking it up.

## Quick sheet
- =SUM, =AVERAGE, =MAX, =MIN, =COUNT on a range such as B2:B6.
- =COUNTIF(range,"condition"); =SUMIF(range,"condition",sum range).
- =VLOOKUP(value,table,column number,FALSE).
- $ fixes a reference. F4 adds it in Excel.

## Flashcards
Which sign starts every formula? :: The equals sign
What does =MAX(B2:B6) return? :: The largest value in the range
Which function counts only cells with numbers? :: COUNT
Which function counts all non-empty cells? :: COUNTA
How is an absolute reference to cell A1 written? :: $A$1
What does =ROUND(45.678,1) give? :: 45.7
What does FALSE mean as the last part of VLOOKUP? :: Exact match
Which chart shows parts of one whole? :: Pie chart
Which chart shows a trend over time? :: Line chart
Which error means division by zero? :: #DIV/0!

## Telugu
- Spreadsheet :: స్ప్రెడ్‌షీట్
- Cell :: సెల్
- Formula :: సూత్రం
- Chart :: చార్ట్
- Row and column :: అడ్డు వరుస మరియు నిలువు వరుస

## Telugu summary
స్ప్రెడ్‌షీట్ (spreadsheet) అనేది సంఖ్యలు, జాబితాల కోసం అడ్డు వరుసలు (rows), నిలువు వరుసలతో (columns) ఏర్పడిన గళ్ల పట్టిక. ప్రతి గడిని సెల్ (cell) అంటారు; దానికి B2 లాంటి చిరునామా ఉంటుంది, అంటే నిలువు వరుస B, అడ్డు వరుస 2. ముందు డేటాను టైప్ చేసి, తరువాత మొత్తాలు, సగటులు, ఫలితాలు లెక్కించే సూత్రాలు (formulas) రాయాలి. ప్రతి సూత్రం సమాన గుర్తు (=) తో మొదలవుతుంది. ఉదాహరణకు =SUM(B2:B6) ఆ పరిధిలోని సంఖ్యలను కూడుతుంది, =AVERAGE(B2:B6) సగటు ఇస్తుంది, =IF(B2>=35,"Pass","Fail") మార్కులు 35 లేదా అంతకు మించి ఉంటే Pass అని చూపిస్తుంది. COUNT సంఖ్యలున్న సెల్‌లను మాత్రమే లెక్కిస్తుంది; COUNTA ఖాళీ కాని అన్ని సెల్‌లను లెక్కిస్తుంది. $A$1 లో ఉన్న డాలర్ గుర్తులు సూత్రాన్ని కాపీ చేసినా చిరునామా మారకుండా చూస్తాయి. Microsoft Excel, LibreOffice Calc రెండూ ఒకే ఫంక్షన్ పేర్లను వాడతాయి.

## Telugu quick sheet
- B2:B6 లాంటి పరిధిపై =SUM, =AVERAGE, =MAX, =MIN, =COUNT వాడాలి.
- =COUNTIF(పరిధి,"షరతు"): షరతుకు సరిపోయే సెల్‌లను లెక్కిస్తుంది.
- =SUMIF(పరిధి,"షరతు",కూడవలసిన పరిధి): సరిపోయే విలువలను కూడుతుంది.
- =VLOOKUP(విలువ,పట్టిక,నిలువు వరుస సంఖ్య,FALSE); FALSE అంటే ఖచ్చితమైన జత.
- $ గుర్తు చిరునామాను స్థిరం చేస్తుంది: $A$1 నిరపేక్ష (absolute), A1 సాపేక్ష (relative).
- Excel లో F4 నొక్కితే $ గుర్తులు చేరతాయి.
- COUNT సంఖ్యలను మాత్రమే లెక్కిస్తుంది; COUNTA ఖాళీ కాని అన్ని సెల్‌లను లెక్కిస్తుంది.
