# Level 2 - MongoDB Intermediate Practice

# Part A — Advanced filtering
## Question 1 — $elemMatch — conditions on one array element
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** subjectProgress:Array of embedded documents; each has status:String, score:Number, subjectId:ObjectId
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", subjectProgress:[
 { subjectId:ObjectId("670000000000000000000001"), status:"COMPLETED", score:86 },
 { subjectId:ObjectId("670000000000000000000002"), status:"IN_PROGRESS", score:42 }
]}
```

**Task:** Find profiles with at least one subjectProgress element where status is COMPLETED and score is at least 80.
**Expected result:** Match only when both conditions are true on the same array element.
**Constraints:** Use $elemMatch; do not let separate array elements satisfy separate conditions.
### Answer

```javascript
db.studentProfiles.find({
  subjectProgress: {
    $elemMatch: {
      status: "COMPLETED",
      score: { $gte: 80 }
    }
  }
})
```


## Question 2 — $all — require multiple array values
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", clubs:["Science","Chess"] }
{ admissionNumber:"ADM-L2-002", clubs:["Science","Music"] }
{ admissionNumber:"ADM-L2-003", clubs:["Chess"] }
```

**Task:** Find profiles whose clubs array contains both Science and Chess, in any order and with possible additional values.
**Expected result:** Only ADM-L2-001 matches.
**Constraints:** Use $all; the array may contain other values too.
### Answer

```javascript
db.studentProfiles.find({
  clubs: { $all: ["Science", "Chess"] }
})
```


## Question 3 — $size query operator
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", clubs:["Science","Chess"] }
{ admissionNumber:"ADM-L2-002", clubs:["Science"] }
{ admissionNumber:"ADM-L2-003", clubs:["Chess","Music","Art"] }
```

**Task:** Find profiles with exactly two club values.
**Expected result:** Only ADM-L2-001 matches.
**Constraints:** Use query-operator $size, not the aggregation expression form.
### Answer

```javascript
db.studentProfiles.find({
  clubs: { $size: 2 }
})
```


## Question 4 — $expr — compare two fields
**Collection:** libraryBooks
**Relevant fields:** availableCopies:Number; totalCopies:Number; title:String
**Sample documents:**

```javascript
{ title:"Mathematics for Schools", totalCopies:12, availableCopies:12 }
{ title:"English Grammar", totalCopies:10, availableCopies:3 }
{ title:"Science Explorer", totalCopies:8, availableCopies:9 }
```

**Task:** Find books where availableCopies is less than totalCopies.
**Expected result:** Only English Grammar matches.
**Constraints:** Compare field values, not a field with a constant.
### Answer

```javascript
db.libraryBooks.find({
  $expr: { $lt: ["$availableCopies", "$totalCopies"] }
})
```


## Question 5 — $text search
**Collection:** libraryBooks
**Relevant fields:** title:String; author:String; category:String
**Sample documents:**

```javascript
{ title:"Science Explorer", author:"Aarav Patel", category:"Science" }
{ title:"English Grammar", author:"Meera Shah", category:"Language" }
{ title:"World History", author:"Rohan Mehta", category:"History" }
```

**Task:** After creating the required text index on title, author, and category, search for the term science.
**Expected result:** Return matching book documents and inspect text-search behaviour.
**Constraints:** $text requires a text index; create it only in the disposable practice database.
### Answer

```javascript
db.libraryBooks.createIndex(
  { title: "text", author: "text", category: "text" }
)

db.libraryBooks.find({ $text: { $search: "science" } })
```


## Question 6 — $jsonSchema query predicate
**Collection:** users
**Relevant fields:** fullName:String; email:String; phoneNumber:String; isActive:Boolean
**Sample documents:**

```javascript
{ fullName:"Aarav Patel", email:"aarav@example.com", phoneNumber:"9876543210", isActive:true }
{ fullName:"Meera Shah", email:"meera@example.com", phoneNumber:9876543210, isActive:true }
{ fullName:"Rohan Mehta", email:"rohan@example.com", phoneNumber:"9988776655", isActive:false }
```

**Task:** Find users where fullName, email, and phoneNumber are strings.
**Expected result:** First and third documents match; the second has a numeric phoneNumber.
**Constraints:** Use $jsonSchema as a query predicate. Do not change collection validation.
### Answer

```javascript
db.users.find({
  $jsonSchema: {
    required: ["fullName", "email", "phoneNumber"],
    properties: {
      fullName: { bsonType: "string" },
      email: { bsonType: "string" },
      phoneNumber: { bsonType: "string" }
    }
  }
})
```


## Question 7 — Advanced regular expressions
**Collection:** users
**Relevant fields:** fullName:String; email:String
**Sample documents:**

```javascript
{ fullName:"Aarav Patel", email:"aarav.patel@example.com" }
{ fullName:"Meera Shah", email:"meera.shah@example.com" }
{ fullName:"Rohan Mehta", email:"rohan.mehta@school.org" }
```

**Task:** Find emails ending in example.com, case-insensitively. Then write a second query for an email local-part beginning with a letter followed by one or more digits.
**Expected result:** The first query returns the first two documents; the second uses an anchored pattern and should exclude unrelated formats.
**Constraints:** Use anchors and quantifiers correctly; explain what the pattern matches.
### Answer

```javascript
// Ending in example.com, case-insensitively
db.users.find({
  email: { $regex: /example\.com$/i }
})

// Local-part: one letter, followed by one or more digits, then @
db.users.find({
  email: { $regex: /^[a-z][0-9]+@/i }
})
```


## Question 8 — Nested embedded-document query with combined conditions
**Collection:** studentProfiles
**Relevant fields:** address.city:String; address.state:String; gender:String; bloodGroup:String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-101", gender:"FEMALE", bloodGroup:"A+", address:{ line1:"12 Satellite Road", city:"Ahmedabad", state:"Gujarat", postalCode:"380015" } }
{ admissionNumber:"ADM-102", gender:"MALE", bloodGroup:"O+", address:{ line1:"5 Park Street", city:"Surat", state:"Gujarat", postalCode:"395007" } }
```

**Task:** Find female students in Gujarat whose bloodGroup is A+ or O+.
**Expected result:** Only ADM-101 matches.
**Constraints:** Use dot notation and combine the conditions without inventing fields.
### Answer

```javascript
db.studentProfiles.find({
  gender: "FEMALE",
  "address.state": "Gujarat",
  bloodGroup: { $in: ["A+", "O+"] }
})
```


# Part B — Advanced updates
## Question 9 — $push
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", clubs:["Science","Chess"] }
```

**Task:** Append Music to the clubs array for ADM-L2-001.
**Expected result:** The array becomes Science, Chess, Music.
**Constraints:** Use $push; do not replace the entire array.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $push: { clubs: "Music" } }
)
```


## Question 10 — $pull
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", clubs:["Science","Chess","Music"] }
```

**Task:** Remove Chess from the clubs array.
**Expected result:** The remaining values are Science and Music.
**Constraints:** Use $pull and preserve nonmatching values.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $pull: { clubs: "Chess" } }
)
```


## Question 11 — $pop — remove first versus last
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** tags:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", tags:["scholarship","new-admission","verified"] }
```

**Task:** On two separate copies, remove the first tag in one and the last tag in the other.
**Expected result:** The two resulting arrays differ as expected.
**Constraints:** Use the correct $pop direction; do not run both updates on the same original fixture.
### Answer

```javascript
// Copy 1: remove the first tag
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-COPY-1" },
  { $pop: { tags: -1 } }
)

// Copy 2: remove the last tag
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-COPY-2" },
  { $pop: { tags: 1 } }
)
```


## Question 12 — $addToSet — avoid duplicates
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", clubs:["Science","Chess"] }
```

**Task:** Attempt to add Chess and Music without duplicating an existing Chess value.
**Expected result:** The array contains one Chess and one newly added Music.
**Constraints:** Use $each if adding multiple candidates.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $addToSet: { clubs: { $each: ["Chess", "Music"] } } }
)
```


## Question 13 — $rename
**Collection:** schools
**Relevant fields:** website:String; name:String
**Sample documents:**

```javascript
{ name:"Sunrise School", website:"https://sunrise.example.com" }
```

**Task:** Rename website to websiteUrl for Sunrise School.
**Expected result:** The URL is preserved under websiteUrl and website no longer exists.
**Constraints:** Do not modify other fields.
### Answer

```javascript
db.schools.updateOne(
  { name: "Sunrise School" },
  { $rename: { website: "websiteUrl" } }
)
```


## Question 14 — $min and $max
**Collection:** libraryBooks
**Relevant fields:** availableCopies:Number; totalCopies:Number; title:String
**Sample documents:**

```javascript
{ title:"Mathematics for Schools", availableCopies:6, totalCopies:12 }
{ title:"English Grammar", availableCopies:7, totalCopies:10 }
```

**Task:** Use the appropriate bound operator to make the first book's availableCopies no greater than 4 and the second book's at least 9.
**Expected result:** First becomes 4; second becomes 9.
**Constraints:** Apply $min/$max according to their comparison behaviour; preserve totalCopies.
### Answer

```javascript
db.libraryBooks.updateOne(
  { title: "Mathematics for Schools" },
  { $min: { availableCopies: 4 } }
)

db.libraryBooks.updateOne(
  { title: "English Grammar" },
  { $max: { availableCopies: 9 } }
)
```


## Question 15 — $currentDate
**Collection:** schools
**Relevant fields:** updatedAt:Date; name:String
**Sample documents:**

```javascript
{ name:"Sunrise School", updatedAt:ISODate("2025-01-01T00:00:00Z") }
```

**Task:** Set updatedAt to the current date/time.
**Expected result:** updatedAt is a BSON Date, not a formatted string.
**Constraints:** Verify the resulting BSON type.
### Answer

```javascript
db.schools.updateOne(
  { name: "Sunrise School" },
  { $currentDate: { updatedAt: true } }
)
```


## Question 16 — Upsert — update or insert
**Collection:** subjects
**Relevant fields:** schoolId:ObjectId; name:String; code:String; isActive:Boolean; createdAt:Date; updatedAt:Date
**Sample documents:**

```javascript
{ schoolId:ObjectId("650000000000000000000001"), name:"Mathematics", code:"MATHE", isActive:true }
```

**Task:** Create or update subject code ART01 for the given school. If absent, insert a complete document with schoolId, name, code, isActive, createdAt, updatedAt; if present, correct name and isActive.
**Expected result:** Exactly one matching subject exists after the operation.
**Constraints:** Enable upsert and ensure the inserted document has all required values.
### Answer

```javascript
const now = new Date()

db.subjects.updateOne(
  {
    schoolId: ObjectId("650000000000000000000001"),
    code: "ART01"
  },
  {
    $set: {
      name: "Art",
      isActive: true,
      updatedAt: now
    },
    $setOnInsert: {
      schoolId: ObjectId("650000000000000000000001"),
      code: "ART01",
      createdAt: now
    }
  },
  { upsert: true }
)
```


## Question 17 — Positional $ — first matched array element
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** subjectProgress:Array; each item has subjectId:ObjectId and status:String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", subjectProgress:[
 { subjectId:ObjectId("670000000000000000000001"), status:"IN_PROGRESS" },
 { subjectId:ObjectId("670000000000000000000002"), status:"IN_PROGRESS" }
]}
```

**Task:** Set status to COMPLETED for the subject with id 670000000000000000000002.
**Expected result:** Only that matching array element changes.
**Constraints:** Include an array-element condition in the query filter.
### Answer

```javascript
db.studentProfiles.updateOne(
  {
    admissionNumber: "ADM-L2-001",
    "subjectProgress.subjectId": ObjectId("670000000000000000000002")
  },
  {
    $set: { "subjectProgress.$.status": "COMPLETED" }
  }
)
```


## Question 18 — All positional $[]
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** subjectProgress:Array; each item has status:String
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", subjectProgress:[{status:"IN_PROGRESS"},{status:"IN_PROGRESS"}] }
```

**Task:** Set every subjectProgress element's status to REVIEWED.
**Expected result:** All array elements become REVIEWED.
**Constraints:** Use $[] rather than updating only the first match.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $set: { "subjectProgress.$[].status": "REVIEWED" } }
)
```


## Question 19 — Filtered positional $[identifier] and arrayFilters
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** subjectProgress:Array; each item has status:String and score:Number
**Sample documents:**

```javascript
{ admissionNumber:"ADM-L2-001", subjectProgress:[
 {status:"COMPLETED",score:86},{status:"IN_PROGRESS",score:42},{status:"COMPLETED",score:95}
]}
```

**Task:** Set status to HONOURS only for elements whose score is at least 90.
**Expected result:** Only the third element changes.
**Constraints:** Use a named filtered positional identifier and arrayFilters.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $set: { "subjectProgress.$[subject].status": "HONOURS" } },
  { arrayFilters: [{ "subject.score": { $gte: 90 } }] }
)
```


# Part C — Aggregation fundamentals
## Question 20 — aggregate() method and pipeline with $match
**Collection:** bookLoans
**Relevant fields:** status:String; dueDate:Date; fineAmount:Number; schoolId:ObjectId
**Sample documents:**

```javascript
{ status:"ISSUED", dueDate:ISODate("2026-12-01T00:00:00Z"), fineAmount:25, schoolId:ObjectId("650000000000000000000001") }
{ status:"RETURNED", dueDate:ISODate("2026-12-02T00:00:00Z"), fineAmount:0, schoolId:ObjectId("650000000000000000000001") }
{ status:"ISSUED", dueDate:ISODate("2026-12-20T00:00:00Z"), fineAmount:0, schoolId:ObjectId("650000000000000000000001") }
```

**Task:** Use aggregate() to select ISSUED loans for the school whose dueDate is before 2026-12-12.
**Expected result:** Only the first document passes.
**Constraints:** Use a pipeline array and compare BSON Dates.
### Answer

```javascript
db.bookLoans.aggregate([
  {
    $match: {
      status: "ISSUED",
      schoolId: ObjectId("650000000000000000000001"),
      dueDate: { $lt: ISODate("2026-12-12T00:00:00Z") }
    }
  }
])
```


## Question 21 — $project
**Collection:** studentAttendances
**Relevant fields:** studentId:ObjectId; date:Date; status:String; remarks:String
**Sample documents:**

```javascript
{ studentId:ObjectId("640000000000000000000001"), date:ISODate("2026-12-10T00:00:00Z"), status:"ABSENT", remarks:"Medical" }
{ studentId:ObjectId("640000000000000000000002"), date:ISODate("2026-12-10T00:00:00Z"), status:"PRESENT", remarks:"" }
```

**Task:** Return only studentId, date, and status; exclude _id.
**Expected result:** Each result has exactly those three fields.
**Constraints:** Use aggregation $project and observe inclusion/exclusion rules.
### Answer

```javascript
db.studentAttendances.aggregate([
  {
    $project: {
      _id: 0,
      studentId: 1,
      date: 1,
      status: 1
    }
  }
])
```


## Question 22 — $group
**Collection:** marks
**Relevant fields:** examId:ObjectId; obtainedMarks:Number; studentId:ObjectId
**Sample documents:**

```javascript
{ examId:ObjectId("680000000000000000000001"), studentId:ObjectId("640000000000000000000001"), obtainedMarks:82 }
{ examId:ObjectId("680000000000000000000001"), studentId:ObjectId("640000000000000000000002"), obtainedMarks:91 }
{ examId:ObjectId("680000000000000000000002"), studentId:ObjectId("640000000000000000000003"), obtainedMarks:76 }
```

**Task:** Group by examId and calculate the number of mark records and average obtainedMarks.
**Expected result:** One result per exam with count and average.
**Constraints:** Use $group accumulators; do not calculate outside MongoDB.
### Answer

```javascript
db.marks.aggregate([
  {
    $group: {
      _id: "$examId",
      count: { $sum: 1 },
      averageMarks: { $avg: "$obtainedMarks" }
    }
  }
])
```


## Question 23 — $sort, $skip, and $limit
**Collection:** libraryBooks
**Relevant fields:** title:String; availableCopies:Number
**Sample documents:**

```javascript
{title:"Book A",availableCopies:2}
{title:"Book B",availableCopies:8}
{title:"Book C",availableCopies:5}
{title:"Book D",availableCopies:1}
```

**Task:** Sort availableCopies descending, skip the first result, and return the next two.
**Expected result:** Book C and Book A, in that order.
**Constraints:** Order the stages to produce the requested page.
### Answer

```javascript
db.libraryBooks.aggregate([
  { $sort: { availableCopies: -1 } },
  { $skip: 1 },
  { $limit: 2 }
])
```


## Question 24 — $count
**Collection:** bookLoans
**Relevant fields:** status:String; schoolId:ObjectId
**Sample documents:**

```javascript
{status:"ISSUED",schoolId:ObjectId("650000000000000000000001")}
{status:"RETURNED",schoolId:ObjectId("650000000000000000000001")}
{status:"ISSUED",schoolId:ObjectId("650000000000000000000001")}
```

**Task:** Count ISSUED loans for the given school in an aggregation pipeline.
**Expected result:** One count document reports 2.
**Constraints:** Filter before the $count stage.
### Answer

```javascript
db.bookLoans.aggregate([
  {
    $match: {
      status: "ISSUED",
      schoolId: ObjectId("650000000000000000000001")
    }
  },
  { $count: "issuedLoanCount" }
])
```


## Question 25 — $unwind
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String; admissionNumber:String
**Sample documents:**

```javascript
{admissionNumber:"ADM-L2-001",clubs:["Science","Chess"]}
{admissionNumber:"ADM-L2-002",clubs:["Music"]}
```

**Task:** Produce one pipeline result per club, retaining admissionNumber and the individual club value.
**Expected result:** Three output documents are produced.
**Constraints:** clubs is a practice-only extension, not a field seeded by Setup.js.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $project: {
      admissionNumber: 1,
      club: "$clubs"
    }
  },
  { $unwind: "$club" }
])
```


## Question 26 — $addFields and $set stage alias
**Collection:** libraryBooks
**Relevant fields:** title:String; totalCopies:Number; availableCopies:Number
**Sample documents:**

```javascript
{title:"Book A",totalCopies:12,availableCopies:5}
{title:"Book B",totalCopies:8,availableCopies:8}
```

**Task:** Add unavailableCopies = totalCopies - availableCopies. Write one version with $addFields and an equivalent version with aggregation $set.
**Expected result:** Computed values are 7 and 0; original fields remain.
**Constraints:** Do not confuse aggregation $set with update operator $set.
### Answer

```javascript
// $addFields version
db.libraryBooks.aggregate([
  {
    $addFields: {
      unavailableCopies: { $subtract: ["$totalCopies", "$availableCopies"] }
    }
  }
])

// Equivalent $set version
db.libraryBooks.aggregate([
  {
    $set: {
      unavailableCopies: { $subtract: ["$totalCopies", "$availableCopies"] }
    }
  }
])
```


## Question 27 — $lookup — join related collections
**Collection:** studentEnrollments joined to users
**Relevant fields:** studentEnrollments.studentId:ObjectId; users._id:ObjectId; users.fullName:String
**Sample documents:**

```javascript
studentEnrollments: {studentId:ObjectId("640000000000000000000001"),classId:ObjectId("690000000000000000000001"),status:"ACTIVE"}
users: {_id:ObjectId("640000000000000000000001"),fullName:"Aarav Patel"}
```

**Task:** Join studentEnrollments to users using studentId and _id.
**Expected result:** Each enrollment contains a joined array with its matching user.
**Constraints:** Use actual collection name users; do not invent a students collection.
### Answer

```javascript
db.studentEnrollments.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "studentId",
      foreignField: "_id",
      as: "student"
    }
  }
])
```


## Question 28 — $cond
**Collection:** marks
**Relevant fields:** obtainedMarks:Number; maxMarks:Number; studentId:ObjectId
**Sample documents:**

```javascript
{studentId:ObjectId("640000000000000000000001"),obtainedMarks:82,maxMarks:100}
{studentId:ObjectId("640000000000000000000002"),obtainedMarks:28,maxMarks:100}
```

**Task:** Add result = PASS when obtainedMarks is at least 35, otherwise FAIL.
**Expected result:** First is PASS; second is FAIL.
**Constraints:** Use aggregation expression $cond.
### Answer

```javascript
db.marks.aggregate([
  {
    $addFields: {
      result: {
        $cond: [
          { $gte: ["$obtainedMarks", 35] },
          "PASS",
          "FAIL"
        ]
      }
    }
  }
])
```


## Question 29 — $ifNull
**Collection:** bookLoans
**Relevant fields:** returnedAt:Date|null; status:String; fineAmount:Number
**Sample documents:**

```javascript
{status:"ISSUED",returnedAt:null,fineAmount:20}
{status:"RETURNED",returnedAt:ISODate("2026-12-01T00:00:00Z"),fineAmount:0}
{status:"ISSUED",fineAmount:15}
```

**Task:** Add displayReturnedAt using returnedAt when non-null, otherwise the string Not returned.
**Expected result:** First and third show Not returned; second retains its date.
**Constraints:** Test explicit null and missing field.
### Answer

```javascript
db.bookLoans.aggregate([
  {
    $addFields: {
      displayReturnedAt: {
        $ifNull: ["$returnedAt", "Not returned"]
      }
    }
  }
])
```


## Question 30 — $switch
**Collection:** marks
**Relevant fields:** obtainedMarks:Number; studentId:ObjectId
**Sample documents:**

```javascript
{studentId:ObjectId("640000000000000000000001"),obtainedMarks:92}
{studentId:ObjectId("640000000000000000000002"),obtainedMarks:76}
{studentId:ObjectId("640000000000000000000003"),obtainedMarks:41}
{studentId:ObjectId("640000000000000000000004"),obtainedMarks:22}
```

**Task:** Add performanceBand: 90+ Excellent; 70—89 Good; 35—69 Pass; below 35 Needs Improvement.
**Expected result:** Each document receives the correct band.
**Constraints:** Use $switch with explicit branches and a default.
### Answer

```javascript
db.marks.aggregate([
  {
    $addFields: {
      performanceBand: {
        $switch: {
          branches: [
            { case: { $gte: ["$obtainedMarks", 90] }, then: "Excellent" },
            { case: { $gte: ["$obtainedMarks", 70] }, then: "Good" },
            { case: { $gte: ["$obtainedMarks", 35] }, then: "Pass" }
          ],
          default: "Needs Improvement"
        }
      }
    }
  }
])
```


# Part D — Date, string, and array aggregation expressions
The source prompt names these expression families without enumerating every member. These questions cover common Level 2 fundamentals and avoid the advanced Level 3 expressions listed in the original syllabus.
## Question 31 — Date expressions — extract date components
**Collection:** studentAttendances
**Relevant fields:** date:Date; status:String; studentId:ObjectId
**Sample documents:**

```javascript
{studentId:ObjectId("640000000000000000000001"),date:ISODate("2026-12-10T00:00:00Z"),status:"PRESENT"}
{studentId:ObjectId("640000000000000000000002"),date:ISODate("2026-12-11T00:00:00Z"),status:"ABSENT"}
```

**Task:** Add attendanceYear, attendanceMonth, and attendanceDay from date.
**Expected result:** Each result has the correct year, month number, and day of month.
**Constraints:** Use $year, $month, and $dayOfMonth.
### Answer

```javascript
db.studentAttendances.aggregate([
  {
    $addFields: {
      attendanceYear: { $year: "$date" },
      attendanceMonth: { $month: "$date" },
      attendanceDay: { $dayOfMonth: "$date" }
    }
  }
])
```


## Question 32 — String expressions — normalize and combine
**Collection:** users
**Relevant fields:** fullName:String; email:String
**Sample documents:**

```javascript
{fullName:"  Aarav Patel  ",email:"AARAV.PATEL@EXAMPLE.COM"}
{fullName:"Meera Shah",email:"meera@example.com"}
```

**Task:** Add normalizedName by trimming whitespace, normalizedEmail by lowercasing, and a label combining both with a separator.
**Expected result:** Computed values are normalized; original values remain unchanged.
**Constraints:** Use Level 2 expressions such as $trim, $toLower, and $concat.
### Answer

```javascript
db.users.aggregate([
  {
    $addFields: {
      normalizedName: { $trim: { input: "$fullName" } },
      normalizedEmail: { $toLower: "$email" }
    }
  },
  {
    $addFields: {
      label: {
        $concat: ["$normalizedName", " - ", "$normalizedEmail"]
      }
    }
  }
])
```


## Question 33 — Array aggregation expression — $size
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String; admissionNumber:String
**Sample documents:**

```javascript
{admissionNumber:"ADM-L2-001",clubs:["Science","Chess"]}
{admissionNumber:"ADM-L2-002",clubs:["Music"]}
```

**Task:** Add clubCount with the number of club values.
**Expected result:** Counts are 2 and 1.
**Constraints:** Use aggregation-expression $size, distinct from the query operator.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $addFields: {
      clubCount: { $size: { $ifNull: ["$clubs", []] } }
    }
  }
])
```


## Question 34 — Array aggregation expression — $in
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs:Array of String; admissionNumber:String
**Sample documents:**

```javascript
{admissionNumber:"ADM-L2-001",clubs:["Science","Chess"]}
{admissionNumber:"ADM-L2-002",clubs:["Music"]}
```

**Task:** Add hasScienceClub as a boolean indicating whether clubs contains Science.
**Expected result:** First is true; second is false.
**Constraints:** Use aggregation expression $in.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $addFields: {
      hasScienceClub: { $in: ["Science", { $ifNull: ["$clubs", []] }] }
    }
  }
])
```


# Part E — Pagination and integrated querying
## Question 35 — Pagination — deterministic page
**Collection:** studentAttendances
**Relevant fields:** schoolId:ObjectId; date:Date; studentId:ObjectId; status:String
**Sample documents:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10T00:00:00Z"),studentId:ObjectId("640000000000000000000001"),status:"PRESENT"}
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10T00:00:00Z"),studentId:ObjectId("640000000000000000000002"),status:"ABSENT"}
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-11T00:00:00Z"),studentId:ObjectId("640000000000000000000003"),status:"LATE"}
```

**Task:** Create page 2 of attendance records for a school, two records per page, sorted by date ascending and then _id ascending.
**Expected result:** Return records in the requested page window when sufficient data exists.
**Constraints:** Use a deterministic tie-breaker; explain why sorting only by date can make pagination unstable.
### Answer

```javascript
const schoolId = ObjectId("650000000000000000000001")
const page = 2
const pageSize = 2

db.studentAttendances.aggregate([
  { $match: { schoolId: schoolId } },
  { $sort: { date: 1, _id: 1 } },
  { $skip: (page - 1) * pageSize },
  { $limit: pageSize }
])
```


## Question 36 — Multi-collection report — enrollment, student, class
**Collection:** studentEnrollments joined with users and classes
**Relevant fields:** studentEnrollments.studentId:ObjectId; classId:ObjectId; status:String; users._id:ObjectId; users.fullName:String; classes._id:ObjectId; classes.name:String
**Sample documents:**

```javascript
studentEnrollments: {studentId:ObjectId("640000000000000000000001"),classId:ObjectId("690000000000000000000001"),status:"ACTIVE"}
users: {_id:ObjectId("640000000000000000000001"),fullName:"Aarav Patel"}
classes: {_id:ObjectId("690000000000000000000001"),name:"Class 1"}
```

**Task:** Create an ACTIVE enrollment report containing student fullName and class name.
**Expected result:** Each row represents one active enrollment with its student and class details.
**Constraints:** Use multiple $lookup stages and the actual users and classes collection names.
### Answer

```javascript
db.studentEnrollments.aggregate([
  { $match: { status: "ACTIVE" } },
  {
    $lookup: {
      from: "users",
      localField: "studentId",
      foreignField: "_id",
      as: "student"
    }
  },
  {
    $lookup: {
      from: "classes",
      localField: "classId",
      foreignField: "_id",
      as: "class"
    }
  },
  {
    $project: {
      _id: 0,
      status: 1,
      fullName: { $arrayElemAt: ["$student.fullName", 0] },
      className: { $arrayElemAt: ["$class.name", 0] }
    }
  }
])
```


## Question 37 — Integrated multi-condition query
**Collection:** bookLoans
**Relevant fields:** schoolId:ObjectId; status:String; dueDate:Date; fineAmount:Number; issuedAt:Date
**Sample documents:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),status:"ISSUED",dueDate:ISODate("2026-12-01T00:00:00Z"),fineAmount:25,issuedAt:ISODate("2026-11-01T00:00:00Z")}
{schoolId:ObjectId("650000000000000000000001"),status:"ISSUED",dueDate:ISODate("2026-12-20T00:00:00Z"),fineAmount:0,issuedAt:ISODate("2026-11-10T00:00:00Z")}
{schoolId:ObjectId("650000000000000000000002"),status:"RETURNED",dueDate:ISODate("2026-12-01T00:00:00Z"),fineAmount:40,issuedAt:ISODate("2026-10-20T00:00:00Z")}
```

**Task:** Find overdue ISSUED loans for one school, due before a supplied cutoff, with fineAmount greater than zero; return only report fields.
**Expected result:** Only the first sample loan matches.
**Constraints:** Keep school, status, due-date, and fine conditions all active.
### Answer

```javascript
db.bookLoans.find(
  {
    schoolId: ObjectId("650000000000000000000001"),
    status: "ISSUED",
    dueDate: { $lt: ISODate("2026-12-12T00:00:00Z") },
    fineAmount: { $gt: 0 }
  },
  {
    _id: 0,
    schoolId: 1,
    status: 1,
    dueDate: 1,
    fineAmount: 1,
    issuedAt: 1
  }
)
```

## Coverage 38 — $setOnInsert and upsert-only fields
**Collection:** subjects
**Relevant fields:** schoolId, name, code, isActive, createdAt, updatedAt
**Task:** On an upsert for a subject code, set name, isActive, and updatedAt normally, while setting createdAt only when MongoDB inserts a new document.
**Expected result:** Existing subjects keep their original createdAt; inserted subjects receive both timestamps.
**Constraints:** Use $setOnInsert with upsert true and do not overwrite existing createdAt.
### Answer

```javascript
const now = new Date()

db.subjects.updateOne(
  {
    schoolId: ObjectId("650000000000000000000001"),
    code: "ART01"
  },
  {
    $set: {
      name: "Art",
      isActive: true,
      updatedAt: now
    },
    $setOnInsert: {
      createdAt: now
    }
  },
  { upsert: true }
)
```

## Coverage 39 — Remove several array values with $pullAll
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** clubs
**Task:** Remove both Chess and Music from a student's clubs array in one update.
**Expected result:** Other clubs remain unchanged and matching values are removed.
**Constraints:** Use $pullAll; do not replace the whole array.
### Answer

```javascript
db.studentProfiles.updateOne(
  { admissionNumber: "ADM-L2-001" },
  { $pullAll: { clubs: ["Chess", "Music"] } }
)
```

## Coverage 40 — Slice array expressions
**Collection:** studentProfiles (practice-only fixture)
**Relevant fields:** subjectProgress
**Task:** Add firstTwoSubjects containing the first two subjectProgress elements and lastSubject containing only the final element.
**Expected result:** The original array remains unchanged and computed fields reflect position.
**Constraints:** Use aggregation-expression $slice; handle missing or empty arrays safely.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $addFields: {
      firstTwoSubjects: {
        $slice: [{ $ifNull: ["$subjectProgress", []] }, 2]
      },
      lastSubject: {
        $slice: [{ $ifNull: ["$subjectProgress", []] }, -1]
      }
    }
  }
])
```

## Coverage 41 — Sort groups by count
**Collection:** marks
**Relevant fields:** grade
**Task:** Count marks by grade and return the grades sorted by frequency from highest to lowest.
**Expected result:** One row per grade with a count and a frequency-based sort.
**Constraints:** Use $sortByCount.
### Answer

```javascript
db.marks.aggregate([
  { $sortByCount: "$grade" }
])
```
