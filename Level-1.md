# Level 1 - MongoDB Fundamentals

Practice these exercises in the `school_management` database. Use a disposable practice database or restore the setup data before testing destructive operations.

## Question 1 — Insert one school
**Collection:** schools
**Relevant fields:** name, type, board, city, state, postalCode, website, udiseNumber, isVerified, isActive, createdAt, updatedAt, deletedAt
**Sample documents:**

```javascript
{
  name: "Bright Future School",
  type: "PRIVATE",
  board: "CBSE",
  city: "Vadodara",
  state: "Gujarat",
  postalCode: "390007",
  website: "https://brightfuture.example.com",
  udiseNumber: "UDISE-003",
  isVerified: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null
}
```

**Task:** Write one insertOne() operation to add Bright Future School with type PRIVATE, board CBSE, city Vadodara, state Gujarat, postalCode 390007, website https://brightfuture.example.com, udiseNumber UDISE-003, isVerified true, isActive true, createdAt and updatedAt set to the current date, and deletedAt null.
**Expected result:** Exactly one new document is inserted. Do not supply _id manually; dates must be BSON Date values; include every specified field.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.insertOne({
  name: "Bright Future School",
  type: "PRIVATE",
  board: "CBSE",
  city: "Vadodara",
  state: "Gujarat",
  postalCode: "390007",
  website: "https://brightfuture.example.com",
  udiseNumber: "UDISE-003",
  isVerified: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null
})
```


## Question 2 — Insert many subjects
**Collection:** subjects
**Relevant fields:** schoolId:ObjectId, name:String, code:String, isActive:Boolean, createdAt:Date, updatedAt:Date
**Sample documents:**

```javascript
[
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "English",
    code: "ENGLI",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "Science",
    code: "SCIEN",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "Gujarati",
    code: "GUJAR",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]
```

**Task:** Insert three subject documents for the same school: English/ENGLI, Science/SCIEN, and Gujarati/GUJAR. All must be active and use the current date for both timestamps.
**Expected result:** Exactly three documents are inserted in one insertMany() call. Reuse the supplied schoolId and do not manually set _id.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.subjects.insertMany([
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "English",
    code: "ENGLI",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "Science",
    code: "SCIEN",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "Gujarati",
    code: "GUJAR",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
])
```


## Question 3 — Find all active schools
**Collection:** schools
**Relevant fields:** name:String, city:String, type:String, isActive:Boolean, deletedAt:Date|null
**Sample documents:**

```javascript
{ name:"Sunrise School", city:"Ahmedabad", type:"PUBLIC", isActive:true, deletedAt:null }
{ name:"Greenfield School", city:"Surat", type:"PRIVATE", isActive:false, deletedAt:null }
{ name:"Riverdale School", city:"Vadodara", type:"PRIVATE", isActive:true, deletedAt:null }
```

**Task:** Use find() to return every active school.
**Expected result:** Return matching documents from schools only. Do not modify data.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({ isActive: true })
```


## Question 4 — Find one user by email
**Collection:** users
**Relevant fields:** email:String, fullName:String, isActive:Boolean, schoolId:ObjectId
**Sample documents:**

```javascript
{ _id:ObjectId("675a30000000000000000001"), fullName:"Aarav Patel", email:"aarav@example.com", isActive:true, schoolId:ObjectId("675a10000000000000000001") }
{ _id:ObjectId("675a30000000000000000002"), fullName:"Riya Shah", email:"riya@example.com", isActive:true, schoolId:ObjectId("675a10000000000000000001") }
```

**Task:** Use findOne() to retrieve the user whose email is riya@example.com.
**Expected result:** Return at most one document and match the email exactly.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.users.findOne({ email: "riya@example.com" })
```


## Question 5 — Projection: show selected school fields
**Collection:** schools
**Relevant fields:** name:String, city:String, state:String, board:String, isActive:Boolean
**Sample documents:**

```javascript
{ name:"Sunrise School", city:"Ahmedabad", state:"Gujarat", board:"CBSE", isActive:true }
{ name:"Greenfield School", city:"Surat", state:"Gujarat", board:"ICSE", isActive:true }
```

**Task:** Use find() with projection to show only name, city, and board for all schools. Exclude _id.
**Expected result:** Do not return state, isActive, or other fields.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({},{_id:0,name:1,city:1,board:1})
```


## Question 6 — Sort and limit top marks
**Collection:** marks
**Relevant fields:** studentId:ObjectId, obtainedMarks:Number, maxMarks:Number, grade:String
**Sample documents:**

```javascript
{ studentId:ObjectId("675a30000000000000000001"), obtainedMarks:91, maxMarks:100, grade:"A+" }
{ studentId:ObjectId("675a30000000000000000002"), obtainedMarks:76, maxMarks:100, grade:"B" }
{ studentId:ObjectId("675a30000000000000000003"), obtainedMarks:98, maxMarks:100, grade:"A+" }
{ studentId:ObjectId("675a30000000000000000004"), obtainedMarks:84, maxMarks:100, grade:"A" }
```

**Task:** Return the two highest-scoring marks documents, sorted by obtainedMarks descending.
**Expected result:** Use find(), sort(), and limit(). Keep all fields.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.marks.find().sort({ obtainedMarks: -1 }).limit(2)
```


## Question 7 — Skip and paginate books
**Collection:** libraryBooks
**Relevant fields:** title:String, category:String, totalCopies:Number, availableCopies:Number
**Sample documents:**

```javascript
{ title:"Mathematics for Schools", category:"Education", totalCopies:10, availableCopies:7 }
{ title:"English Grammar", category:"Language", totalCopies:8, availableCopies:8 }
{ title:"Science Explorer", category:"Science", totalCopies:12, availableCopies:4 }
{ title:"World History", category:"History", totalCopies:9, availableCopies:9 }
{ title:"Computer Fundamentals", category:"Technology", totalCopies:6, availableCopies:2 }
```

**Task:** Return page 2 when the page size is 2, ordered by title ascending.
**Expected result:** Use sort(), skip(), and limit(). Do not alter records.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.libraryBooks.find().sort({ title: 1 }).skip(2).limit(2)
```


## Question 8 — Equality operator
**Collection:** schools
**Relevant fields:** board:String, type:String, city:String
**Sample documents:**

```javascript
{ name:"Sunrise", board:"CBSE", type:"PUBLIC", city:"Ahmedabad" }
{ name:"Greenfield", board:"ICSE", type:"PRIVATE", city:"Surat" }
{ name:"Riverdale", board:"CBSE", type:"PRIVATE", city:"Vadodara" }
```

**Task:** Find schools whose board is exactly CBSE using the explicit equality comparison operator.
**Expected result:** Return both matching schools; do not filter by type.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({ board: { $eq: "CBSE" } })
```


## Question 9 — Not-equal operator
**Collection:** bookLoans
**Relevant fields:** status:String, fineAmount:Number, returnedAt:Date|null
**Sample documents:**

```javascript
{ status:"RETURNED", fineAmount:0, returnedAt:ISODate("2025-03-01T00:00:00Z") }
{ status:"ISSUED", fineAmount:25, returnedAt:null }
{ status:"ISSUED", fineAmount:0, returnedAt:null }
```

**Task:** Find all loans whose status is not RETURNED.
**Expected result:** Use the explicit not-equal comparison operator. Do not add a fineAmount condition.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.bookLoans.find({ status: { $ne: "RETURNED" } })
```


## Question 10 — Greater-than operator
**Collection:** marks
**Relevant fields:** obtainedMarks:Number, maxMarks:Number, grade:String
**Sample documents:**

```javascript
{ obtainedMarks:34, maxMarks:100, grade:"F" }
{ obtainedMarks:68, maxMarks:100, grade:"C" }
{ obtainedMarks:92, maxMarks:100, grade:"A+" }
```

**Task:** Find marks documents where obtainedMarks is greater than 70.
**Expected result:** 70 itself must not match.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.marks.find({ obtainedMarks: { $gt: 70 } })
```


## Question 11 — Greater-than-or-equal operator
**Collection:** libraryBooks
**Relevant fields:** availableCopies:Number, totalCopies:Number, title:String
**Sample documents:**

```javascript
{ title:"Book A", availableCopies:2, totalCopies:10 }
{ title:"Book B", availableCopies:5, totalCopies:10 }
{ title:"Book C", availableCopies:8, totalCopies:10 }
```

**Task:** Find books with at least 5 available copies.
**Expected result:** Use the greater-than-or-equal operator; include the document with exactly 5.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.libraryBooks.find({ availableCopies: { $gte: 5 } })
```


## Question 12 — Less-than operator
**Collection:** marks
**Relevant fields:** obtainedMarks:Number, maxMarks:Number
**Sample documents:**

```javascript
{ obtainedMarks:34, maxMarks:100 }
{ obtainedMarks:35, maxMarks:100 }
{ obtainedMarks:49, maxMarks:100 }
```

**Task:** Find students' marks where obtainedMarks is below 35.
**Expected result:** Use strict less-than; 35 must not match.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.marks.find({ obtainedMarks: { $lt: 35 } })
```


## Question 13 — Less-than-or-equal operator
**Collection:** bookLoans
**Relevant fields:** fineAmount:Number, status:String
**Sample documents:**

```javascript
{ fineAmount:0, status:"RETURNED" }
{ fineAmount:50, status:"ISSUED" }
{ fineAmount:100, status:"ISSUED" }
```

**Task:** Find loans with fineAmount of 50 or less.
**Expected result:** Include zero and 50; exclude 100.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.bookLoans.find({ fineAmount: { $lte: 50 } })
```


## Question 14 — In operator
**Collection:** schools
**Relevant fields:** city:String, board:String
**Sample documents:**

```javascript
{ name:"A", city:"Ahmedabad", board:"CBSE" }
{ name:"B", city:"Surat", board:"ICSE" }
{ name:"C", city:"Rajkot", board:"STATE" }
{ name:"D", city:"Vadodara", board:"CBSE" }
```

**Task:** Find schools located in Ahmedabad, Surat, or Vadodara using $in.
**Expected result:** Match any one of the three city values.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({ city: { $in: ["Ahmedabad", "Surat", "Vadodara"] } })
```


## Question 15 — Not-in operator
**Collection:** leaveRequests
**Relevant fields:** status:String, applicantType:String, reason:String
**Sample documents:**

```javascript
{ status:"PENDING", applicantType:"STUDENT", reason:"Medical appointment" }
{ status:"APPROVED", applicantType:"TEACHER", reason:"Family function" }
{ status:"REJECTED", applicantType:"STUDENT", reason:"Personal reasons" }
```

**Task:** Find leave requests whose status is neither APPROVED nor REJECTED.
**Expected result:** Use $nin and return PENDING requests only for the supplied sample.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.leaveRequests.find({ status: { $nin: ["APPROVED", "REJECTED"] } })
```


## Question 16 — AND logical operator
**Collection:** schools
**Relevant fields:** isActive:Boolean, isVerified:Boolean, type:String
**Sample documents:**

```javascript
{ name:"A", isActive:true, isVerified:true, type:"PRIVATE" }
{ name:"B", isActive:true, isVerified:false, type:"PRIVATE" }
{ name:"C", isActive:false, isVerified:true, type:"PUBLIC" }
```

**Task:** Find schools that are both active and verified using explicit $and.
**Expected result:** Both conditions must be true.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({
  $and: [
    { isActive: true },
    { isVerified: true }
  ]
})
```


## Question 17 — OR logical operator
**Collection:** leaveRequests
**Relevant fields:** status:String, applicantType:String, reason:String
**Sample documents:**

```javascript
{ status:"PENDING", applicantType:"STUDENT", reason:"Medical appointment" }
{ status:"APPROVED", applicantType:"TEACHER", reason:"Family function" }
{ status:"REJECTED", applicantType:"STUDENT", reason:"Personal reasons" }
```

**Task:** Find leave requests that are either PENDING or REJECTED using $or.
**Expected result:** Return both matching statuses and no APPROVED request.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.leaveRequests.find({
  $or: [
    { status: "PENDING" },
    { status: "REJECTED" }
  ]
})
```


## Question 18 — NOR logical operator
**Collection:** schools
**Relevant fields:** type:String, board:String, city:String
**Sample documents:**

```javascript
{ name:"A", type:"PUBLIC", board:"CBSE", city:"Ahmedabad" }
{ name:"B", type:"PRIVATE", board:"ICSE", city:"Surat" }
{ name:"C", type:"OTHER", board:"STATE", city:"Rajkot" }
```

**Task:** Find schools that are neither PUBLIC nor ICSE-board schools using $nor.
**Expected result:** Exclude a document if either forbidden condition matches.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({
  $nor: [
    { type: "PUBLIC" },
    { board: "ICSE" }
  ]
})
```


## Question 19 — NOT logical operator
**Collection:** libraryBooks
**Relevant fields:** availableCopies:Number, title:String
**Sample documents:**

```javascript
{ title:"A", availableCopies:0 }
{ title:"B", availableCopies:3 }
{ title:"C", availableCopies:8 }
```

**Task:** Find books for which availableCopies is not greater than 5, using $not with a comparison expression.
**Expected result:** Include 0, 3, and 5 if present; exclude values greater than 5.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.libraryBooks.find({ availableCopies: { $not: { $gt: 5 } } })
```


## Question 20 — Exists element operator
**Collection:** users
**Relevant fields:** phoneNumber:String, email:String, fullName:String
**Sample documents:**

```javascript
{ fullName:"Aarav Patel", email:"aarav@example.com", phoneNumber:"9876543210" }
{ fullName:"Riya Shah", email:"riya@example.com" }
{ fullName:"Kabir Mehta", email:"kabir@example.com", phoneNumber:null }
```

**Task:** Find users for whom phoneNumber field exists, including a field explicitly set to null.
**Expected result:** Use $exists:true; distinguish a missing field from a present null value.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.users.find({ phoneNumber: { $exists: true } })
  ```


## Question 21 — Type element operator
**Collection:** schools
**Relevant fields:** deletedAt:Date|null, name:String
**Sample documents:**

```javascript
{ name:"A", deletedAt:null }
{ name:"B", deletedAt:ISODate("2025-01-01T00:00:00Z") }
{ name:"C" }
```

**Task:** Find schools whose deletedAt field has BSON type date.
**Expected result:** Use $type and do not include null or missing values.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.find({ deletedAt: { $type: "date" } })
```


## Question 22 — Regex evaluation operator
**Collection:** users
**Relevant fields:** email:String, fullName:String
**Sample documents:**

```javascript
{ fullName:"Aarav Patel", email:"aarav.patel@example.com" }
{ fullName:"Riya Shah", email:"riya.shah@example.com" }
{ fullName:"Kabir Mehta", email:"kabir@school.org" }
```

**Task:** Find users whose email ends with example.com using $regex.
**Expected result:** Use a case-insensitive-safe pattern where appropriate; do not match school.org.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.users.find({ email: { $regex: /example\.com$/i } })
```


## Question 23 — Mod evaluation operator
**Collection:** timetables
**Relevant fields:** period:Number, dayOfWeek:Number, room:String
**Sample documents:**

```javascript
{ period:1, dayOfWeek:1, room:"Room 1" }
{ period:2, dayOfWeek:1, room:"Room 2" }
{ period:3, dayOfWeek:2, room:"Room 3" }
{ period:4, dayOfWeek:2, room:"Room 4" }
```

**Task:** Find timetable entries whose period number is even using $mod.
**Expected result:** Return periods 2 and 4 only.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.timetables.find({ period: { $mod: [2, 0] } })
```


## Question 24 — Update one with set
**Collection:** schools
**Relevant fields:** name:String, isActive:Boolean, updatedAt:Date
**Sample documents:**

```javascript
{ _id:ObjectId("675a10000000000000000001"), name:"Sunrise School", isActive:true, updatedAt:ISODate("2025-01-01T00:00:00Z") }
{ _id:ObjectId("675a10000000000000000002"), name:"Greenfield School", isActive:true, updatedAt:ISODate("2025-01-01T00:00:00Z") }
```

**Task:** Use updateOne() and $set to deactivate only the school with the first supplied _id, and update its updatedAt timestamp.
**Expected result:** Do not change the second school or any unrelated field.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.schools.updateOne(
  { _id: ObjectId("675a10000000000000000001") },
  {
    $set: {
      isActive: false,
      updatedAt: new Date()
    }
  }
)
```


## Question 25 — Update many with inc
**Collection:** libraryBooks
**Relevant fields:** availableCopies:Number, title:String, updatedAt:Date
**Sample documents:**

```javascript
{ title:"Book A", availableCopies:4, updatedAt:ISODate("2025-01-01T00:00:00Z") }
{ title:"Book B", availableCopies:7, updatedAt:ISODate("2025-01-01T00:00:00Z") }
{ title:"Book C", availableCopies:2, updatedAt:ISODate("2025-01-01T00:00:00Z") }
```

**Task:** Use updateMany() and $inc to increase availableCopies by 1 for every book in category Science. Assume the sample documents also have category values Science, Science, and Language in that order.
**Expected result:** Only the two Science documents should change.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.libraryBooks.updateMany(
  { category: "Science" },
  { $inc: { availableCopies: 1 } }
)
```


## Question 26 — Replace one document
**Collection:** subjects
**Relevant fields:** _id:ObjectId, schoolId:ObjectId, name:String, code:String, isActive:Boolean, createdAt:Date, updatedAt:Date
**Sample documents:**

```javascript
{ _id:ObjectId("675a20000000000000000001"), schoolId:ObjectId("675a10000000000000000001"), name:"Maths", code:"MATH", isActive:true, createdAt:ISODate("2025-01-01T00:00:00Z"), updatedAt:ISODate("2025-01-01T00:00:00Z") }
```

**Task:** Use replaceOne() to replace the subject document identified by its _id with a complete document named Mathematics, code MATHE, isActive true, preserving the same schoolId and setting both timestamps to the current date.
**Expected result:** Replacement must include all intended fields. Do not accidentally remove schoolId or timestamps.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.subjects.replaceOne(
  { _id: ObjectId("675a20000000000000000001") },
  {
    schoolId: ObjectId("675a10000000000000000001"),
    name: "Mathematics",
    code: "MATHE",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
)
```


## Question 27 — Delete one
**Collection:** leaveRequests
**Relevant fields:** _id:ObjectId, status:String, reason:String
**Sample documents:**

```javascript
{ _id:ObjectId("675a40000000000000000001"), status:"REJECTED", reason:"Personal reasons" }
{ _id:ObjectId("675a40000000000000000002"), status:"REJECTED", reason:"Medical appointment" }
{ _id:ObjectId("675a40000000000000000003"), status:"PENDING", reason:"Family function" }
```

**Task:** Delete exactly the rejected leave request with the first supplied _id using deleteOne().
**Expected result:** Only one document must be deleted. Do not delete all rejected requests.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.leaveRequests.deleteOne({
  _id: ObjectId("675a40000000000000000001")
})
```


## Question 28 — Delete many
**Collection:** studentAttendances
**Relevant fields:** date:Date, status:String, remarks:String
**Sample documents:**

```javascript
{ date:ISODate("2025-01-01T00:00:00Z"), status:"ABSENT", remarks:"" }
{ date:ISODate("2025-01-02T00:00:00Z"), status:"PRESENT", remarks:"" }
{ date:ISODate("2025-01-03T00:00:00Z"), status:"ABSENT", remarks:"" }
```

**Task:** Delete all student attendance documents in this practice dataset whose status is ABSENT.
**Expected result:** Use deleteMany() with a precise filter. PRESENT records must remain.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.studentAttendances.deleteMany({ status: "ABSENT" })
```


## Question 29 — Count documents
**Collection:** users
**Relevant fields:** isActive:Boolean, roleId:ObjectId, schoolId:ObjectId
**Sample documents:**

```javascript
{ fullName:"A", isActive:true }
{ fullName:"B", isActive:false }
{ fullName:"C", isActive:true }
{ fullName:"D", isActive:true }
```

**Task:** Count all active users using countDocuments().
**Expected result:** Return a count, not the user documents.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.users.countDocuments({ isActive: true })
```


## Question 30 — Distinct values
**Collection:** libraryBooks
**Relevant fields:** category:String, title:String
**Sample documents:**

```javascriptī
{ title:"Book A", category:"Science" }
{ title:"Book B", category:"Language" }
{ title:"Book C", category:"Science" }
{ title:"Book D", category:"History" }
```

**Task:** Return the distinct category values in libraryBooks.
**Expected result:** Use distinct(); duplicate category values should appear once.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.libraryBooks.distinct("category")
```


## Question 31 — Unset a field
**Collection:** users
**Relevant fields:** phoneNumber:String, fullName:String, email:String
**Sample documents:**

```javascript
{ fullName:"Aarav Patel", email:"aarav@example.com", phoneNumber:"9876543210" }
{ fullName:"Riya Shah", email:"riya@example.com", phoneNumber:"9876543211" }
```

**Task:** Use updateOne() with $unset to remove phoneNumber from the user whose email is riya@example.com.
**Expected result:** Do not remove email or fullName.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.users.updateOne(
  { email: "riya@example.com" },
  { $unset: { phoneNumber: "" } }
)
```


## Question 32 — Multiply numeric field
**Collection:** marks
**Relevant fields:** obtainedMarks:Number, maxMarks:Number, grade:String
**Sample documents:**

```javascript
{ studentId:ObjectId("675a30000000000000000001"), obtainedMarks:40, maxMarks:100, grade:"D" }
{ studentId:ObjectId("675a30000000000000000002"), obtainedMarks:60, maxMarks:100, grade:"C" }
```

**Task:** Use $mul to multiply obtainedMarks by 2 for the first supplied student only.
**Expected result:** Do not modify maxMarks or the second student's document.
**Constraints:** Write the query yourself; do not modify unrelated documents or fields. Verify the result after running the operation.
### Answer

```javascript
db.marks.updateOne(
  { studentId: ObjectId("675a30000000000000000001") },
  { $mul: { obtainedMarks: 2 } }
)
```


## Question 33 — Find one and update atomically
**Collection:** libraryBooks
**Relevant fields:** _id:ObjectId, title:String, availableCopies:Number, updatedAt:Date
**Sample documents:**

```javascript
{ _id:ObjectId("675a50000000000000000001"), title:"Science Explorer", availableCopies:4, updatedAt:ISODate("2025-01-01T00:00:00Z") }
{ _id:ObjectId("675a50000000000000000002"), title:"English Grammar", availableCopies:8, updatedAt:ISODate("2025-01-01T00:00:00Z") }
```

**Task:** Use findOneAndUpdate() to increase availableCopies by 1 for Science Explorer and return the document as it existed before the update.
**Expected result:** Exactly one matching document is updated. The returned value must reflect the pre-update document.
**Constraints:** Use the title as the filter; do not modify the other book. Explicitly choose the return-before-update behaviour.

### Answer

```javascript
db.libraryBooks.findOneAndUpdate(
  { title: "Science Explorer" },
  {
    $inc: { availableCopies: 1 },
    $set: { updatedAt: new Date() }
  },
  { returnDocument: "before" }
)
```

## Question 34 — Find one and delete atomically
**Collection:** leaveRequests
**Relevant fields:** _id:ObjectId, status:String, applicantType:String, reason:String
**Sample documents:**

```javascript
{ _id:ObjectId("675a60000000000000000001"), status:"REJECTED", applicantType:"STUDENT", reason:"Personal reasons" }
{ _id:ObjectId("675a60000000000000000002"), status:"REJECTED", applicantType:"TEACHER", reason:"Family function" }
{ _id:ObjectId("675a60000000000000000003"), status:"PENDING", applicantType:"STUDENT", reason:"Medical appointment" }
```

**Task:** Use findOneAndDelete() to delete and return only the rejected student leave request.
**Expected result:** The matching document is returned by the operation and removed from the collection. The rejected teacher request and pending request remain.
**Constraints:** Match both status and applicantType so that only the intended document is deleted.

### Answer

```javascript
db.leaveRequests.findOneAndDelete({
  status: "REJECTED",
  applicantType: "STUDENT"
})
```

## Question 35 — Estimated collection count
**Collection:** users
**Relevant fields:** isActive, schoolId
**Task:** Compare `countDocuments()` for an exact active-user count with `estimatedDocumentCount()` for an approximate collection-wide count.
**Expected result:** The exact method may use a filter; the estimated method does not accept an arbitrary filter.
**Constraints:** Use both methods and explain the difference between them.
### Answer

```javascript
db.users.countDocuments({ isActive: true })

db.users.estimatedDocumentCount()
```

## Question 36 — Cursor iteration and array conversion
**Collection:** schools
**Relevant fields:** name, city, isActive
**Task:** Retrieve active schools, convert the cursor to an array, and also demonstrate cursor iteration with `forEach()`.
**Expected result:** Both operations read the same filtered documents without modifying them.
**Constraints:** Use `find().toArray()` and `find().forEach(...)`; keep the filter identical.
### Answer

```javascript
db.schools.find({ isActive: true }).toArray()

db.schools.find({ isActive: true }).forEach(school => {
  print(school.name)
})
```

## Question 37 — Case-insensitive and deterministic collation
**Collection:** users
**Relevant fields:** fullName
**Task:** Find the user named `aarav patel` without case sensitivity and sort the results deterministically.
**Expected result:** Collation applies matching and sorting consistently for the selected locale.
**Constraints:** Use a read operation with `collation: { locale: "en", strength: 2 }`.
### Answer

```javascript
db.users.find(
  { fullName: "aarav patel" }
).sort({ fullName: 1 }).collation({
  locale: "en",
  strength: 2
})
```
