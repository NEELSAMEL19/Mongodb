# Level 3 - MongoDB Advanced Practice

# Part A — Advanced aggregation pipelines
## Question 1 — Complex multi-stage pipeline — school attendance analytics
**Collection / context:** studentAttendances joined to users and classes
**Relevant fields:** schoolId, studentId, classId, date, status; users._id/fullName; classes._id/name
**Sample documents / setup:**

```javascript
studentAttendances:
{schoolId:ObjectId("650000000000000000000001"),studentId:ObjectId("640000000000000000000001"),classId:ObjectId("690000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT"}
{schoolId:ObjectId("650000000000000000000001"),studentId:ObjectId("640000000000000000000001"),classId:ObjectId("690000000000000000000001"),date:ISODate("2026-12-11"),status:"ABSENT"}
users: {_id:ObjectId("640000000000000000000001"),fullName:"Aarav Patel"}
classes: {_id:ObjectId("690000000000000000000001"),name:"Class 1"}
```

**Task:** Build a pipeline for one school and a date range. Calculate total attendance records and absences per class, include class name, sort by absence count descending, and return the top classes.
**Expected result:** One summary row per class, with totals and absence counts.
**Constraints:** Use multiple stages and joins; preserve the school/date filter early and keep the output shape deliberate.
### Answer

```javascript
const schoolId = ObjectId("650000000000000000000001")
const startDate = ISODate("2026-12-01T00:00:00Z")
const endDate = ISODate("2027-01-01T00:00:00Z")

db.studentAttendances.aggregate([
  { $match: {
      schoolId: schoolId,
      date: { $gte: startDate, $lt: endDate }
  }},
  {
    $lookup: {
      from: "classes",
      localField: "classId",
      foreignField: "_id",
      as: "class"
    }
  },
  { $unwind: "$class" },
  {
    $group: {
      _id: "$classId",
      className: { $first: "$class.name" },
      totalRecords: { $sum: 1 },
      absenceCount: {
        $sum: { $cond: [{ $eq: ["$status", "ABSENT"] }, 1, 0] }
      }
    }
  },
  { $sort: { absenceCount: -1, _id: 1 } },
  { $limit: 10 }
])
```

## Question 2 — Advanced $lookup — correlated pipeline join
**Collection / context:** studentEnrollments joined to studentAttendances
**Relevant fields:** studentEnrollments._id/studentId/schoolId/classId/status; studentAttendances.studentId/schoolId/date/status
**Sample documents / setup:**

```javascript
studentEnrollments:
{studentId:ObjectId("640000000000000000000001"),schoolId:ObjectId("650000000000000000000001"),status:"ACTIVE"}
studentAttendances:
{studentId:ObjectId("640000000000000000000001"),schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"ABSENT"}
{studentId:ObjectId("640000000000000000000001"),schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-11"),status:"PRESENT"}
```

**Task:** Join each active enrollment to that student's attendance records in the same school, limited to a supplied date range and only ABSENT records. Return an absentCount per enrollment.
**Expected result:** Each active enrollment appears with its number of qualifying absences, including zero when no matching attendance exists.
**Constraints:** Use $lookup with let and a pipeline; handle empty lookup arrays correctly.
### Answer

```javascript
const startDate = ISODate("2026-12-01T00:00:00Z")
const endDate = ISODate("2027-01-01T00:00:00Z")

db.studentEnrollments.aggregate([
  { $match: { status: "ACTIVE" } },
  {
    $lookup: {
      from: "studentAttendances",
      let: {
        studentId: "$studentId",
        schoolId: "$schoolId"
      },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$studentId", "$$studentId"] },
                { $eq: ["$schoolId", "$$schoolId"] },
                { $gte: ["$date", startDate] },
                { $lt: ["$date", endDate] },
                { $eq: ["$status", "ABSENT"] }
              ]
            }
          }
        }
      ],
      as: "absences"
    }
  },
  {
    $set: {
      absentCount: { $size: "$absences" }
    }
  },
  { $project: { absences: 0 } }
])
```

## Question 3 — $unwind options — preserve empty arrays and capture index
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** subjectProgress:Array of embedded documents
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",subjectProgress:[{subjectCode:"MATH",score:92},{subjectCode:"SCI",score:78}]}
{admissionNumber:"ADM-L3-002",subjectProgress:[]}
{admissionNumber:"ADM-L3-003"}
```

**Task:** Flatten subjectProgress while retaining profiles whose array is empty or missing, and add the array element position to each emitted row.
**Expected result:** Two rows for ADM-L3-001 and one preserved row each for ADM-L3-002 and ADM-L3-003, with null/absent element and index as appropriate.
**Constraints:** Practise preserveNullAndEmptyArrays and includeArrayIndex. Clearly handle missing versus empty.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $unwind: {
      path: "$subjectProgress",
      preserveNullAndEmptyArrays: true,
      includeArrayIndex: "subjectIndex"
    }
  },
  {
    $project: {
      _id: 0,
      admissionNumber: 1,
      subjectProgress: 1,
      subjectIndex: {
        $ifNull: ["$subjectIndex", null]
      }
    }
  }
])
```

## Question 4 — $facet — parallel dashboard panels
**Collection / context:** studentAttendances
**Relevant fields:** schoolId, date, status, classId
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT",classId:ObjectId("690000000000000000000001")}
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"ABSENT",classId:ObjectId("690000000000000000000001")}
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-11"),status:"LATE",classId:ObjectId("690000000000000000000002")}
```

**Task:** Create one dashboard document with three facets: status counts, daily attendance totals, and the five most frequently absent classes.
**Expected result:** One output document containing three independent result arrays.
**Constraints:** Apply the school filter before $facet where possible. Each facet must have its own correct pipeline.
### Answer

```javascript
const schoolId = ObjectId("650000000000000000000001")

db.studentAttendances.aggregate([
  { $match: { schoolId: schoolId } },
  {
    $facet: {
      statusCounts: [
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ],
      dailyTotals: [
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
            total: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ],
      frequentlyAbsentClasses: [
        { $match: { status: "ABSENT" } },
        { $sortByCount: "$classId" },
        { $limit: 5 }
      ]
    }
  }
])
```

## Question 5 — $bucket — fixed attendance bands
**Collection / context:** marks
**Relevant fields:** obtainedMarks:Number; maxMarks:Number; examId:ObjectId
**Sample documents / setup:**

```javascript
{obtainedMarks:22,maxMarks:100,examId:ObjectId("680000000000000000000001")}
{obtainedMarks:48,maxMarks:100,examId:ObjectId("680000000000000000000001")}
{obtainedMarks:76,maxMarks:100,examId:ObjectId("680000000000000000000001")}
{obtainedMarks:94,maxMarks:100,examId:ObjectId("680000000000000000000001")}
```

**Task:** Group marks into score bands [0,35), [35,60), [60,80), and [80,101), with a count in each bucket.
**Expected result:** Four bucket summaries with the expected counts.
**Constraints:** Define boundaries and default behaviour explicitly.
### Answer

```javascript
db.marks.aggregate([
  { $match: { examId: ObjectId("680000000000000000000001") } },
  {
    $bucket: {
      groupBy: "$obtainedMarks",
      boundaries: [0, 35, 60, 80, 101],
      default: "Outside range",
      output: { count: { $sum: 1 } }
    }
  }
])
```

## Question 6 — $bucketAuto — automatic distribution
**Collection / context:** libraryBooks
**Relevant fields:** totalCopies:Number; availableCopies:Number; category:String
**Sample documents / setup:**

```javascript
{title:"A",totalCopies:5,availableCopies:1,category:"Science"}
{title:"B",totalCopies:8,availableCopies:4,category:"Language"}
{title:"C",totalCopies:12,availableCopies:9,category:"Science"}
{title:"D",totalCopies:15,availableCopies:12,category:"History"}
```

**Task:** Create three approximately equal-population buckets based on totalCopies and include the average availableCopies per bucket.
**Expected result:** Up to three data-driven bucket ranges with counts and averages.
**Constraints:** Explain that bucketAuto boundaries are data-dependent and may not be identical on another dataset.
### Answer

```javascript
db.libraryBooks.aggregate([
  {
    $bucketAuto: {
      groupBy: "$totalCopies",
      buckets: 3,
      output: {
        count: { $sum: 1 },
        averageAvailableCopies: { $avg: "$availableCopies" }
      }
    }
  }
])
```

## Question 7 — $replaceRoot and $replaceWith
**Collection / context:** studentProfiles
**Relevant fields:** address embedded document; userId; admissionNumber
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",userId:ObjectId("640000000000000000000001"),address:{line1:"12 Satellite Road",city:"Ahmedabad",state:"Gujarat",postalCode:"380015"}}
```

**Task:** Produce an output document based on address, while retaining admissionNumber and userId in the new root.
**Expected result:** Each output document has address fields at the root plus the two retained identifiers.
**Constraints:** Write one version with $replaceRoot and an equivalent version with $replaceWith. Ensure the replacement expression is an object.
### Answer

```javascript
// $replaceRoot
db.studentProfiles.aggregate([
  {
    $replaceRoot: {
      newRoot: {
        $mergeObjects: [
          "$address",
          { admissionNumber: "$admissionNumber", userId: "$userId" }
        ]
      }
    }
  }
])

// Equivalent $replaceWith
db.studentProfiles.aggregate([
  {
    $replaceWith: {
      $mergeObjects: [
        "$address",
        { admissionNumber: "$admissionNumber", userId: "$userId" }
      ]
    }
  }
])
```

## Question 8 — $unionWith — combine two attendance collections
**Collection / context:** studentAttendances and teacherAttendances
**Relevant fields:** Both contain schoolId, date, status; studentAttendances has studentId; teacherAttendances has teacherId
**Sample documents / setup:**

```javascript
studentAttendances: {schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT",studentId:ObjectId("640000000000000000000001")}
teacherAttendances: {schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"ABSENT",teacherId:ObjectId("640000000000000000000002")}
```

**Task:** Create a unified daily attendance feed with a common personId and personType field, combining students and teachers.
**Expected result:** One combined stream with normalized fields and a type discriminator.
**Constraints:** Use $unionWith and project compatible output shapes. The collections remain separate.
### Answer

```javascript
db.studentAttendances.aggregate([
  { $match: { schoolId: ObjectId("650000000000000000000001") } },
  {
    $project: {
      _id: 0,
      date: 1,
      status: 1,
      personId: "$studentId",
      personType: { $literal: "STUDENT" }
    }
  },
  {
    $unionWith: {
      coll: "teacherAttendances",
      pipeline: [
        { $match: { schoolId: ObjectId("650000000000000000000001") } },
        {
          $project: {
            _id: 0,
            date: 1,
            status: 1,
            personId: "$teacherId",
            personType: { $literal: "TEACHER" }
          }
        }
      ]
    }
  }
])
```

## Question 9 — $graphLookup — traverse prerequisite subjects
**Collection / context:** subjects (practice-only extension)
**Relevant fields:** _id; name; prerequisiteSubjectIds:Array of ObjectId
**Sample documents / setup:**

```javascript
{_id:ObjectId("670000000000000000000001"),name:"Mathematics",prerequisiteSubjectIds:[]}
{_id:ObjectId("670000000000000000000002"),name:"Algebra",prerequisiteSubjectIds:[ObjectId("670000000000000000000001")]}
{_id:ObjectId("670000000000000000000003"),name:"Advanced Algebra",prerequisiteSubjectIds:[ObjectId("670000000000000000000002")]}
```

**Task:** Starting from Advanced Algebra, recursively find all prerequisite subjects and include traversal depth.
**Expected result:** Algebra and Mathematics appear in traversal results with their depths.
**Constraints:** Use the practice-only relationship direction consistently; set a sensible maxDepth and avoid cycles.
### Answer

```javascript
db.subjects.aggregate([
  { $match: { name: "Advanced Algebra" } },
  {
    $graphLookup: {
      from: "subjects",
      startWith: "$prerequisiteSubjectIds",
      connectFromField: "prerequisiteSubjectIds",
      connectToField: "_id",
      as: "prerequisites",
      maxDepth: 10,
      depthField: "depth"
    }
  },
  { $project: { _id: 0, name: 1, prerequisites: 1 } }
])
```

## Question 10 — $merge — materialize a reusable report
**Collection / context:** studentAttendances into a dedicated report collection
**Relevant fields:** schoolId, date, status; output key schoolId + classId + day
**Sample documents / setup:**

```javascript
Input attendance records:
{schoolId:ObjectId("650000000000000000000001"),classId:ObjectId("690000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT"}
{schoolId:ObjectId("650000000000000000000001"),classId:ObjectId("690000000000000000000001"),date:ISODate("2026-12-10"),status:"ABSENT"}
```

**Task:** Aggregate daily totals by school, class, and date, then merge into attendanceDailyReports using a deterministic unique key and an explicit whenMatched/whenNotMatched policy.
**Expected result:** Rerunning the pipeline updates or replaces the corresponding report rows according to the selected policy.
**Constraints:** Create a disposable target collection. Explain idempotency and the unique key.
### Answer

```javascript
db.studentAttendances.aggregate([
  {
    $group: {
      _id: {
        schoolId: "$schoolId",
        classId: "$classId",
        day: { $dateTrunc: { date: "$date", unit: "day", timezone: "UTC" } }
      },
      presentCount: {
        $sum: { $cond: [{ $eq: ["$status", "PRESENT"] }, 1, 0] }
      },
      absentCount: {
        $sum: { $cond: [{ $eq: ["$status", "ABSENT"] }, 1, 0] }
      },
      totalCount: { $sum: 1 }
    }
  },
  {
    $replaceWith: {
      $mergeObjects: [
        "$_id",
        { presentCount: "$presentCount", absentCount: "$absentCount", totalCount: "$totalCount" }
      ]
    }
  },
  {
    $merge: {
      into: "attendanceDailyReports",
      on: ["schoolId", "classId", "day"],
      whenMatched: "replace",
      whenNotMatched: "insert"
    }
  }
])
```

## Question 11 — $out — create a full report snapshot
**Collection / context:** bookLoans into a disposable snapshot collection
**Relevant fields:** schoolId, bookId, studentId, status, dueDate, fineAmount
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),bookId:ObjectId("6A000000000000000000000001"),studentId:ObjectId("640000000000000000000001"),status:"ISSUED",dueDate:ISODate("2026-12-01"),fineAmount:25}
```

**Task:** Create a complete snapshot collection containing only overdue ISSUED loans, with a calculated overdue category.
**Expected result:** A separate snapshot collection is created from the pipeline output.
**Constraints:** Use $out as the final stage. Never target the source collection or production data.
### Answer

```javascript
const cutoffDate = ISODate("2026-12-12T00:00:00Z")

db.bookLoans.aggregate([
  { $match: { status: "ISSUED", dueDate: { $lt: cutoffDate } } },
  {
    $set: {
      overdueCategory: {
        $cond: [{ $gt: ["$fineAmount", 0] }, "OVERDUE_WITH_FINE", "OVERDUE"]
      }
    }
  },
  { $out: "overdueLoansSnapshot" }
])
```

## Question 12 — $setWindowFields — ranking within each class
**Collection / context:** marks
**Relevant fields:** schoolId, examId, studentId, obtainedMarks
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),examId:ObjectId("680000000000000000000001"),studentId:ObjectId("640000000000000000000001"),obtainedMarks:92}
{schoolId:ObjectId("650000000000000000000001"),examId:ObjectId("680000000000000000000001"),studentId:ObjectId("640000000000000000000002"),obtainedMarks:76}
{schoolId:ObjectId("650000000000000000000001"),examId:ObjectId("680000000000000000000001"),studentId:ObjectId("640000000000000000000003"),obtainedMarks:76}
```

**Task:** Rank students by obtainedMarks within each exam, keeping ties at the same rank, and add a row number as a second field.
**Expected result:** Each mark record includes a rank and unique row number within its exam partition.
**Constraints:** Use a partition key and deterministic sort. Choose suitable ranking operators and explain tie behaviour.
### Answer

```javascript
db.marks.aggregate([
  { $sort: { examId: 1, obtainedMarks: -1, studentId: 1 } },
  {
    $setWindowFields: {
      partitionBy: "$examId",
      sortBy: { obtainedMarks: -1, studentId: 1 },
      output: {
        rank: { $rank: {} },
        rowNumber: { $documentNumber: {} }
      }
    }
  }
])
```

## Question 13 — $densify — create missing dates in a series
**Collection / context:** studentAttendances
**Relevant fields:** date:Date; schoolId:ObjectId; status:String
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT"}
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-12"),status:"ABSENT"}
```

**Task:** Create a continuous daily date series between the observed dates for this school, including the missing day.
**Expected result:** An additional date row for 2026-12-11 appears in the densified output.
**Constraints:** Use $densify with explicit bounds/step and partitioning where appropriate. It generates rows; it does not infer attendance status.
### Answer

```javascript
db.studentAttendances.aggregate([
  { $match: { schoolId: ObjectId("650000000000000000000001") } },
  { $sort: { date: 1 } },
  {
    $densify: {
      field: "date",
      partitionByFields: ["schoolId"],
      range: { step: 1, unit: "day", bounds: "full" }
    }
  }
])
```

## Question 14 — $fill — fill missing values in a time series
**Collection / context:** studentAttendances aggregated by date
**Relevant fields:** date:Date; presentCount:Number; absentCount:Number
**Sample documents / setup:**

```javascript
{date:ISODate("2026-12-10"),presentCount:10,absentCount:2}
{date:ISODate("2026-12-11"),presentCount:null,absentCount:null}
{date:ISODate("2026-12-12"),presentCount:8,absentCount:4}
```

**Task:** Fill missing daily counts using the previous known value, and compare with a linear fill for a numeric metric.
**Expected result:** Missing values are populated according to the selected fill method.
**Constraints:** Use $fill and state the sort/partition assumptions. Do not confuse filling values with generating missing dates.
### Answer

```javascript
db.studentAttendances.aggregate([
  {
    $fill: {
      sortBy: { date: 1 },
      output: {
        presentCount: { method: "locf" },
        absentCount: { method: "locf" }
      }
    }
  }
])

// Linear fill alternative
db.studentAttendances.aggregate([
  {
    $fill: {
      sortBy: { date: 1 },
      output: {
        presentCount: { method: "linear" },
        absentCount: { method: "linear" }
      }
    }
  }
])
```

# Part B — Advanced aggregation expressions
## Question 15 — $filter — select qualifying array elements
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** subjectProgress:Array with subjectCode, score, status
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",subjectProgress:[{subjectCode:"MATH",score:92,status:"COMPLETED"},{subjectCode:"SCI",score:78,status:"COMPLETED"},{subjectCode:"ENG",score:45,status:"IN_PROGRESS"}]}
```

**Task:** Add highScoringSubjects containing only completed subjectProgress elements with score at least 80.
**Expected result:** Only the MATH element remains in the new array.
**Constraints:** Use $filter and do not remove the original subjectProgress field.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $set: {
      highScoringSubjects: {
        $filter: {
          input: { $ifNull: ["$subjectProgress", []] },
          as: "subject",
          cond: {
            $and: [
              { $eq: ["$$subject.status", "COMPLETED"] },
              { $gte: ["$$subject.score", 80] }
            ]
          }
        }
      }
    }
  }
])
```

## Question 16 — $map — transform every array element
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** subjectProgress:Array
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",subjectProgress:[{subjectCode:"MATH",score:92},{subjectCode:"SCI",score:78}]}
```

**Task:** Add a compact progressSummary array containing subjectCode and a scorePercent value calculated from score out of 100.
**Expected result:** Each original element maps to one transformed summary element.
**Constraints:** Use $map and preserve array order.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $set: {
      progressSummary: {
        $map: {
          input: { $ifNull: ["$subjectProgress", []] },
          as: "subject",
          in: {
            subjectCode: "$$subject.subjectCode",
            scorePercent: "$$subject.score"
          }
        }
      }
    }
  }
])
```

## Question 17 — $reduce — calculate an array total
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** subjectProgress.attempts:Array of Number
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",subjectProgress:[{subjectCode:"MATH",attempts:[70,84,92]},{subjectCode:"SCI",attempts:[65,78]}]}
```

**Task:** Calculate total attempts score across every attempt in every subjectProgress element, using an aggregation expression.
**Expected result:** The result is 389 for this fixture.
**Constraints:** Use nested array processing with $reduce. Handle an empty or missing array safely.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $set: {
      totalAttemptsScore: {
        $reduce: {
          input: { $ifNull: ["$subjectProgress", []] },
          initialValue: 0,
          in: {
            $add: [
              "$$value",
              {
                $reduce: {
                  input: { $ifNull: ["$$this.attempts", []] },
                  initialValue: 0,
                  in: { $add: ["$$value", "$$this"] }
                }
              }
            ]
          }
        }
      }
    }
  }
])
```

## Question 18 — $let — reuse intermediate expressions
**Collection / context:** libraryBooks
**Relevant fields:** totalCopies; availableCopies
**Sample documents / setup:**

```javascript
{title:"Science Explorer",totalCopies:12,availableCopies:5}
```

**Task:** Add stockStatus using named intermediate variables for remainingCopies and lowStockThreshold. Return LOW when remaining copies are below 3, otherwise NORMAL.
**Expected result:** Science Explorer is NORMAL with 7 remaining copies.
**Constraints:** Use aggregation-expression $let; keep variable scope correct.
### Answer

```javascript
db.libraryBooks.aggregate([
  {
    $set: {
      stockStatus: {
        $let: {
          vars: {
            remainingCopies: { $subtract: ["$totalCopies", "$availableCopies"] },
            lowStockThreshold: 3
          },
          in: {
            $cond: [
              { $lt: ["$$remainingCopies", "$$lowStockThreshold"] },
              "LOW",
              "NORMAL"
            ]
          }
        }
      }
    }
  }
])
```

## Question 19 — $arrayElemAt — select a particular attempt
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** subjectProgress.attempts:Array
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",subjectProgress:[{subjectCode:"MATH",attempts:[70,84,92]},{subjectCode:"SCI",attempts:[65,78]}]}
```

**Task:** Add latestAttemptScore for each subject as its last attempt value.
**Expected result:** MATH returns 92 and SCI returns 78.
**Constraints:** Use $arrayElemAt with an index expression that handles array length.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $set: {
      latestAttempts: {
        $map: {
          input: { $ifNull: ["$subjectProgress", []] },
          as: "subject",
          in: {
            subjectCode: "$$subject.subjectCode",
            latestAttemptScore: {
              $arrayElemAt: [
                { $ifNull: ["$$subject.attempts", []] },
                { $subtract: [{ $size: { $ifNull: ["$$subject.attempts", []] } }, 1] }
              ]
            }
          }
        }
      }
    }
  }
])
```

## Question 20 — $concatArrays — combine arrays safely
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** clubs:Array; subjectProgress:Array
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",clubs:["Science","Chess"],subjectProgress:[{subjectCode:"MATH"},{subjectCode:"SCI"}]}
```

**Task:** Create a combinedActivity array containing club names and subject codes, represented as consistent tagged objects.
**Expected result:** The result contains four objects, each with a type and value.
**Constraints:** Use $map plus $concatArrays; handle null or missing source arrays.
### Answer

```javascript
db.studentProfiles.aggregate([
  {
    $set: {
      combinedActivity: {
        $concatArrays: [
          {
            $map: {
              input: { $ifNull: ["$clubs", []] },
              as: "club",
              in: { type: "CLUB", value: "$$club" }
            }
          },
          {
            $map: {
              input: { $ifNull: ["$subjectProgress", []] },
              as: "subject",
              in: { type: "SUBJECT", value: "$$subject.subjectCode" }
            }
          }
        ]
      }
    }
  }
])
```

## Question 21 — $objectToArray — inspect dynamic object fields
**Collection / context:** auditLogs
**Relevant fields:** details:Object; action:String; entityType:String
**Sample documents / setup:**

```javascript
{action:"SEED_DATA_CREATED",entityType:"School",details:{runTag:"RUN123",generatedBy:"Setup.js",source:"local"}}
```

**Task:** Transform details into an array of key/value pairs and return one row per audit log.
**Expected result:** The details object becomes an array containing k and v entries.
**Constraints:** Use $objectToArray; do not assume the object has a fixed set of keys.
### Answer

```javascript
db.auditLogs.aggregate([
  {
    $set: {
      detailPairs: { $objectToArray: { $ifNull: ["$details", {}] } }
    }
  }
])
```

## Question 22 — $arrayToObject — rebuild an object from pairs
**Collection / context:** auditLogs (derived practice pipeline)
**Relevant fields:** details:Object
**Sample documents / setup:**

```javascript
{action:"SEED_DATA_CREATED",details:{runTag:"RUN123",generatedBy:"Setup.js"}}
```

**Task:** Convert the details object to key/value pairs, exclude generatedBy, and rebuild the remaining pairs as a details object.
**Expected result:** The rebuilt object contains runTag only.
**Constraints:** Use $objectToArray, filter, then $arrayToObject.
### Answer

```javascript
db.auditLogs.aggregate([
  {
    $set: {
      detailPairs: { $objectToArray: { $ifNull: ["$details", {}] } }
    }
  },
  {
    $set: {
      details: {
        $arrayToObject: {
          $filter: {
            input: "$detailPairs",
            as: "pair",
            cond: { $ne: ["$$pair.k", "generatedBy"] }
          }
        }
      }
    }
  },
  { $project: { detailPairs: 0 } }
])
```

## Question 23 — $dateToString — format BSON dates
**Collection / context:** bookLoans
**Relevant fields:** issuedAt:Date; dueDate:Date; status:String
**Sample documents / setup:**

```javascript
{issuedAt:ISODate("2026-11-01T10:30:00Z"),dueDate:ISODate("2026-12-01T00:00:00Z"),status:"ISSUED"}
```

**Task:** Add issuedDateLabel in YYYY-MM-DD format and dueMonthLabel in YYYY-MM format, using an explicit timezone.
**Expected result:** Formatted labels match the requested formats and timezone.
**Constraints:** Use $dateToString; do not convert stored dates to strings in the collection.
### Answer

```javascript
db.bookLoans.aggregate([
  {
    $set: {
      issuedDateLabel: {
        $dateToString: {
          format: "%Y-%m-%d",
          date: "$issuedAt",
          timezone: "UTC"
        }
      },
      dueMonthLabel: {
        $dateToString: {
          format: "%Y-%m",
          date: "$dueDate",
          timezone: "UTC"
        }
      }
    }
  }
])
```

## Question 24 — $dateDiff — calculate elapsed days
**Collection / context:** bookLoans
**Relevant fields:** issuedAt:Date; returnedAt:Date|null; dueDate:Date
**Sample documents / setup:**

```javascript
{issuedAt:ISODate("2026-11-01T00:00:00Z"),returnedAt:ISODate("2026-11-10T00:00:00Z"),dueDate:ISODate("2026-11-08T00:00:00Z")}
{issuedAt:ISODate("2026-11-01T00:00:00Z"),returnedAt:null,dueDate:ISODate("2026-11-08T00:00:00Z")}
```

**Task:** Calculate the number of whole days between issue and return for returned loans; for active loans calculate days from issue to the current date supplied as a fixed test value.
**Expected result:** Each loan has an elapsedDays value with consistent boundary semantics.
**Constraints:** Use $dateDiff and handle null returnedAt explicitly. Use a fixed test date for reproducibility.
### Answer

```javascript
const fixedTestDate = ISODate("2026-12-12T00:00:00Z")

db.bookLoans.aggregate([
  {
    $set: {
      elapsedDays: {
        $dateDiff: {
          startDate: "$issuedAt",
          endDate: {
            $cond: [
              { $ne: [{ $ifNull: ["$returnedAt", null] }, null] },
              "$returnedAt",
              fixedTestDate
            ]
          },
          unit: "day",
          timezone: "UTC"
        }
      }
    }
  }
])
```

## Question 25 — $dateAdd — calculate a renewal due date
**Collection / context:** bookLoans
**Relevant fields:** dueDate:Date; status:String
**Sample documents / setup:**

```javascript
{status:"ISSUED",dueDate:ISODate("2026-12-01T00:00:00Z")}
```

**Task:** Add renewedDueDate by adding 14 days to dueDate, using UTC.
**Expected result:** The new date is 14 calendar days later.
**Constraints:** Use $dateAdd with an explicit unit and timezone.
### Answer

```javascript
db.bookLoans.aggregate([
  {
    $set: {
      renewedDueDate: {
        $dateAdd: {
          startDate: "$dueDate",
          unit: "day",
          amount: 14,
          timezone: "UTC"
        }
      }
    }
  }
])
```

## Question 26 — $regexMatch — classify strings inside aggregation
**Collection / context:** users
**Relevant fields:** email:String; fullName:String
**Sample documents / setup:**

```javascript
{fullName:"Aarav Patel",email:"aarav.patel@example.com"}
{fullName:"Meera Shah",email:"meera.shah@school.org"}
```

**Task:** Add isExampleDomain indicating whether email ends in example.com, case-insensitively.
**Expected result:** First is true and second is false.
**Constraints:** Use $regexMatch inside an aggregation expression and handle null/missing email.
### Answer

```javascript
db.users.aggregate([
  {
    $set: {
      isExampleDomain: {
        $regexMatch: {
          input: { $ifNull: ["$email", ""] },
          regex: /example\.com$/i
        }
      }
    }
  }
])
```

# Part C — Advanced query operators
## Question 27 — Bitwise query operators — set/any/clear
**Collection / context:** users (practice-only permissionFlags extension)
**Relevant fields:** permissionFlags:Number
**Sample documents / setup:**

```javascript
{fullName:"Aarav Patel",permissionFlags:13}
{fullName:"Meera Shah",permissionFlags:3}
{fullName:"Rohan Mehta",permissionFlags:4}
```

**Task:** Write four separate filters: users with all bits 0 and 2 set; any of bits 1 or 3 set; all bits 0 and 2 clear; any of bits 1 or 3 clear.
**Expected result:** Each filter returns only documents satisfying its respective bit condition.
**Constraints:** Practise $bitsAllSet, $bitsAnySet, $bitsAllClear, and $bitsAnyClear. Use the bit definitions in the fixture note.
### Answer

```javascript
// Bits 0 and 2 set
db.users.find({ permissionFlags: { $bitsAllSet: [0, 2] } })

// Any of bits 1 or 3 set
db.users.find({ permissionFlags: { $bitsAnySet: [1, 3] } })

// Bits 0 and 2 clear
db.users.find({ permissionFlags: { $bitsAllClear: [0, 2] } })

// Any of bits 1 or 3 clear
db.users.find({ permissionFlags: { $bitsAnyClear: [1, 3] } })
```

## Question 28 — $geoWithin — points inside a polygon
**Collection / context:** schools (GeoJSON practice-only extension)
**Relevant fields:** location:GeoJSON Point; serviceArea:GeoJSON Polygon
**Sample documents / setup:**

```javascript
{name:"Central School",location:{type:"Point",coordinates:[72.5714,23.0225]}}
{name:"Outside School",location:{type:"Point",coordinates:[73.0000,23.5000]}}
Polygon: {type:"Polygon",coordinates:[[[72.50,23.00],[72.62,23.00],[72.62,23.08],[72.50,23.08],[72.50,23.00]]]}
```

**Task:** Find schools whose location point falls within the supplied polygon.
**Expected result:** Central School matches; Outside School does not.
**Constraints:** Use GeoJSON coordinates in longitude, latitude order. Add a 2dsphere index for the geometry field.
### Answer

```javascript
db.schools.createIndex({ location: "2dsphere" })

const polygon = {
  type: "Polygon",
  coordinates: [[
    [72.50, 23.00],
    [72.62, 23.00],
    [72.62, 23.08],
    [72.50, 23.08],
    [72.50, 23.00]
  ]]
}

db.schools.find({
  location: { $geoWithin: { $geometry: polygon } }
})
```

## Question 29 — $geoIntersects — geometry intersection
**Collection / context:** schools (GeoJSON practice-only extension)
**Relevant fields:** serviceArea:GeoJSON Polygon
**Sample documents / setup:**

```javascript
{name:"Ahmedabad Zone",serviceArea:{type:"Polygon",coordinates:[[[72.50,23.00],[72.62,23.00],[72.62,23.08],[72.50,23.08],[72.50,23.00]]]}}
Query geometry: {type:"Point",coordinates:[72.5714,23.0225]}
```

**Task:** Find school serviceArea polygons that intersect the supplied point geometry.
**Expected result:** Ahmedabad Zone matches.
**Constraints:** Use $geoIntersects with a GeoJSON geometry and the appropriate geospatial index.
### Answer

```javascript
db.schools.createIndex({ serviceArea: "2dsphere" })

db.schools.find({
  serviceArea: {
    $geoIntersects: {
      $geometry: {
        type: "Point",
        coordinates: [72.5714, 23.0225]
      }
    }
  }
})
```

## Question 30 — $near — nearest schools
**Collection / context:** schools (GeoJSON practice-only extension)
**Relevant fields:** location:GeoJSON Point
**Sample documents / setup:**

```javascript
{name:"School A",location:{type:"Point",coordinates:[72.5714,23.0225]}}
{name:"School B",location:{type:"Point",coordinates:[72.5800,23.0300]}}
{name:"School C",location:{type:"Point",coordinates:[72.7000,23.1000]}}
```

**Task:** Return the three nearest schools to the supplied Ahmedabad coordinate, sorted by distance, with a maximum distance constraint.
**Expected result:** Results are ordered nearest to farthest and respect the maximum distance.
**Constraints:** Create a 2dsphere index. Use $near with GeoJSON Point and distance units in metres.
### Answer

```javascript
db.schools.createIndex({ location: "2dsphere" })

db.schools.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [72.5714, 23.0225]
      },
      $maxDistance: 50000
    }
  }
}).limit(3)
```

## Question 31 — $where — understand legacy server-side JavaScript and its limits
**Collection / context:** libraryBooks
**Relevant fields:** totalCopies:Number; availableCopies:Number; title:String
**Sample documents / setup:**

```javascript
{title:"Book A",totalCopies:12,availableCopies:5}
{title:"Book B",totalCopies:8,availableCopies:8}
```

**Task:** In a disposable environment, demonstrate a $where predicate comparing availableCopies and totalCopies, then explain why an ordinary field comparison with $expr is generally preferable.
**Expected result:** Only Book A satisfies availableCopies less than totalCopies; the explanation identifies performance and security limitations.
**Constraints:** Do not use user-supplied JavaScript, untrusted input, or production data. Check server configuration/version; server-side JavaScript features are deprecated in newer MongoDB versions.
### Answer

```javascript
// Legacy server-side JavaScript; use only in a disposable environment
db.libraryBooks.find({
  $where: "this.availableCopies < this.totalCopies"
})

// Preferred ordinary field comparison
db.libraryBooks.find({
  $expr: { $lt: ["$availableCopies", "$totalCopies"] }
})
```

# Part D — Indexes and query performance
## Question 32 — Single-field index and index inspection
**Collection / context:** studentAttendances
**Relevant fields:** schoolId:ObjectId; date:Date; status:String
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),date:ISODate("2026-12-10"),status:"PRESENT"}
```

**Task:** Create an ascending single-field index on date, inspect the collection's index list, and then remove only the index you created.
**Expected result:** The index appears in index metadata and is removed without affecting _id or other indexes.
**Constraints:** Use createIndex, getIndexes, and dropIndex. Give the index a clear name.
### Answer

```javascript
db.studentAttendances.createIndex(
  { date: 1 },
  { name: "attendance_date_1" }
)

db.studentAttendances.getIndexes()
db.studentAttendances.dropIndex("attendance_date_1")
```

## Question 33 — Compound index and field order
**Collection / context:** studentAttendances
**Relevant fields:** schoolId:ObjectId; date:Date; status:String
**Sample documents / setup:**

```javascript
Typical query: {schoolId:ObjectId("650000000000000000000001"),date:{$gte:ISODate("2026-12-01"),$lt:ISODate("2027-01-01")},status:"ABSENT"}
```

**Task:** Design and create a compound index for the workload. Compare candidate field orders using explain() and justify the order.
**Expected result:** Your chosen index should support the equality and date-range access pattern; the explanation discusses prefix behaviour.
**Constraints:** Do not assume one compound index is optimal for every query.
### Answer

```javascript
const compoundIndexName = "school_status_date_1"

db.studentAttendances.createIndex(
  { schoolId: 1, status: 1, date: 1 },
  { name: compoundIndexName }
)

const workload = {
  schoolId: ObjectId("650000000000000000000001"),
  status: "ABSENT",
  date: { $gte: ISODate("2026-12-01"), $lt: ISODate("2027-01-01") }
}

db.studentAttendances.find(workload).explain("executionStats")

db.studentAttendances.createIndex(
  { schoolId: 1, date: 1, status: 1 },
  { name: "school_date_status_1" }
)

db.studentAttendances.find(workload).explain("executionStats")

// The workload's equality fields should precede the range field.
```

## Question 34 — Multikey index for array fields
**Collection / context:** studentProfiles (practice-only extension)
**Relevant fields:** clubs:Array of String; subjectProgress:Array
**Sample documents / setup:**

```javascript
{admissionNumber:"ADM-L3-001",clubs:["Science","Chess"]}
{admissionNumber:"ADM-L3-002",clubs:["Music"]}
```

**Task:** Create an index that supports queries by clubs membership, run a matching query, and inspect the plan.
**Expected result:** The index is multikey and can support a membership query on clubs.
**Constraints:** The array field is a practice-only extension. Avoid creating a compound multikey index that violates MongoDB restrictions for parallel arrays.
### Answer

```javascript
db.studentProfiles.createIndex(
  { clubs: 1 },
  { name: "clubs_multikey_1" }
)

db.studentProfiles.find(
  { clubs: "Science" }
).explain("executionStats")

db.studentProfiles.getIndexes()
```

## Question 35 — Unique index and duplicate prevention
**Collection / context:** subjects
**Relevant fields:** schoolId:ObjectId; code:String; name:String
**Sample documents / setup:**

```javascript
{schoolId:ObjectId("650000000000000000000001"),code:"MATH",name:"Mathematics"}
{schoolId:ObjectId("650000000000000000000002"),code:"MATH",name:"Mathematics"}
```

**Task:** Enforce uniqueness of subject code within each school, while allowing the same code in different schools. Test a duplicate insert and a valid cross-school insert.
**Expected result:** The duplicate within one school is rejected; the same code in another school is allowed.
**Constraints:** Use a compound unique index. Check and resolve existing duplicates before creating it.
### Answer

```javascript
db.subjects.aggregate([
  { $group: { _id: { schoolId: "$schoolId", code: "$code" }, count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
])

db.subjects.createIndex(
  { schoolId: 1, code: 1 },
  { unique: true, name: "unique_school_code" }
)

try {
  db.subjects.insertOne({
    schoolId: ObjectId("650000000000000000000001"),
    code: "MATH",
    name: "Duplicate Mathematics",
    isActive: true
  })
} catch (error) {
  print("Duplicate rejected:", error.message)
}

db.subjects.insertOne({
  schoolId: ObjectId("650000000000000000000002"),
  code: "MATH",
  name: "Mathematics",
  isActive: true
})
```

## Question 36 — Sparse index — optional field behaviour
**Collection / context:** users
**Relevant fields:** phoneNumber:String (some practice documents may omit it)
**Sample documents / setup:**

```javascript
{fullName:"Aarav Patel",phoneNumber:"9876543210"}
{fullName:"Meera Shah"}
{fullName:"Rohan Mehta",phoneNumber:"9988776655"}
```

**Task:** Create a sparse index on phoneNumber and inspect which documents are indexed conceptually. Compare a query for a specific phone number with a query for missing phoneNumber.
**Expected result:** Only documents containing phoneNumber have entries in the sparse index.
**Constraints:** Use a disposable collection and explain sparse-index query semantics.
### Answer

```javascript
db.users.createIndex(
  { phoneNumber: 1 },
  { sparse: true, name: "phoneNumber_sparse" }
)

db.users.find({ phoneNumber: "9876543210" }).explain("executionStats")
db.users.find({ phoneNumber: { $exists: false } }).explain("executionStats")

// The sparse index normally has no entry for Meera Shah because phoneNumber is missing.
db.users.getIndexes()
```

## Question 37 — TTL index — expire temporary records
**Collection / context:** auditLogs (disposable TTL test collection recommended)
**Relevant fields:** createdAt:Date
**Sample documents / setup:**

```javascript
{action:"TEMP_TEST",createdAt:ISODate("2026-12-12T00:00:00Z")}
{action:"KEEP_TEST",createdAt:ISODate("2026-12-12T00:00:00Z")}
```

**Task:** Create a TTL test collection and an index that expires documents after a short retention period. Observe expiry behaviour.
**Expected result:** Expired records are removed asynchronously after the TTL threshold; deletion is not immediate.
**Constraints:** Never apply TTL to the main auditLogs collection. TTL indexes require a date field and run asynchronously.
### Answer

```javascript
const ttlCollection = db.getCollection("auditLogs_ttl_test")

ttlCollection.insertMany([
  { action: "TEMP_TEST", createdAt: new Date() },
  { action: "KEEP_TEST", createdAt: new Date() }
])

ttlCollection.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 60, name: "createdAt_ttl_60" }
)

ttlCollection.find()
```

## Question 38 — Text index and text search
**Collection / context:** libraryBooks
**Relevant fields:** title:String; author:String; category:String
**Sample documents / setup:**

```javascript
{title:"Science Explorer",author:"Aarav Patel",category:"Science"}
{title:"English Grammar",author:"Meera Shah",category:"Language"}
```

**Task:** Create a text index over title, author, and category, then run a phrase/term search and inspect text score.
**Expected result:** Matching books are returned with a computed relevance score.
**Constraints:** A collection can have only one text index specification, though it can cover multiple fields. Use a disposable collection if one already exists.
### Answer

```javascript
db.libraryBooks.createIndex(
  { title: "text", author: "text", category: "text" },
  { name: "libraryBooks_text" }
)

db.libraryBooks.find(
  { $text: { $search: "\"Science Explorer\"" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```

## Question 39 — Index selection and explain()
**Collection / context:** bookLoans
**Relevant fields:** schoolId:ObjectId; status:String; dueDate:Date; fineAmount:Number
**Sample documents / setup:**

```javascript
Query workload A: {schoolId:ObjectId("650000000000000000000001"),status:"ISSUED"}
Query workload B: {schoolId:ObjectId("650000000000000000000001"),status:"ISSUED",dueDate:{$lt:ISODate("2026-12-12")}}
```

**Task:** Compare query plans before and after candidate indexes. Capture executionStats and compare documents examined, keys examined, and execution time.
**Expected result:** Your written analysis explains which index helps each workload and why.
**Constraints:** Use explain with executionStats. Do not judge solely by one small sample dataset.
### Answer

```javascript
const schoolId = ObjectId("650000000000000000000001")
const workloadA = { schoolId: schoolId, status: "ISSUED" }
const workloadB = {
  schoolId: schoolId,
  status: "ISSUED",
  dueDate: { $lt: ISODate("2026-12-12T00:00:00Z") }
}

db.bookLoans.find(workloadA).explain("executionStats")
db.bookLoans.find(workloadB).explain("executionStats")

db.bookLoans.createIndex({ schoolId: 1, status: 1 }, { name: "school_status" })
db.bookLoans.createIndex(
  { schoolId: 1, status: 1, dueDate: 1 },
  { name: "school_status_dueDate" }
)

db.bookLoans.find(workloadA).explain("executionStats")
db.bookLoans.find(workloadB).explain("executionStats")
```

## Question 40 — Query optimization and covered query diagnosis
**Collection / context:** users
**Relevant fields:** schoolId:ObjectId; isActive:Boolean; fullName:String; email:String
**Sample documents / setup:**

```javascript
Query: find active users in one school, returning only fullName and email.
```

**Task:** Design an index and query projection that can potentially produce a covered query. Use explain() to verify whether the plan is covered.
**Expected result:** The plan should avoid fetching full documents when the selected index contains all filter and projection fields, subject to _id handling.
**Constraints:** Explain the role of projection and index key inclusion. Confirm with executionStats rather than assuming coverage.
### Answer

```javascript
db.users.createIndex(
  { schoolId: 1, isActive: 1, fullName: 1, email: 1 },
  { name: "covered_user_fields" }
)

db.users.find(
  {
    schoolId: ObjectId("650000000000000000000001"),
    isActive: true
  },
  { _id: 0, fullName: 1, email: 1 }
).explain("executionStats")
```

# Part E — Data modelling and schema validation
## Question 41 — Embedding versus referencing decision
**Collection / context:** studentProfiles, guardians, studentGuardians
**Relevant fields:** studentProfiles.userId; guardians._id/fullName/phoneNumber; studentGuardians.studentId/guardianId/relationship/isPrimary
**Sample documents / setup:**

```javascript
studentProfiles: {userId:ObjectId("640000000000000000000001"),admissionNumber:"ADM-001"}
guardians: {_id:ObjectId("710000000000000000000001"),fullName:"Kiran Patel",phoneNumber:"9876543210"}
studentGuardians: {studentId:ObjectId("640000000000000000000001"),guardianId:ObjectId("710000000000000000000001"),relationship:"MOTHER",isPrimary:true}
```

**Task:** Compare an embedded guardian snapshot design with the current referenced-link design. Recommend a model for a school where a guardian can be linked to multiple students and guardian details may change.
**Expected result:** Your answer includes trade-offs for duplication, update frequency, read patterns, document growth, and relationship cardinality.
**Constraints:** Do not change the actual schema; create a concise model decision with sample document shapes.
### Answer

```javascript
/*
  Recommended model: keep guardians in guardians and keep relationship metadata
  in studentGuardians. This avoids duplicating mutable guardian details and
  supports one guardian linked to many students.
*/

// Guardian master document
{
  _id: ObjectId("710000000000000000000001"),
  fullName: "Kiran Patel",
  phoneNumber: "9876543210"
}

// Relationship/link document
{
  studentId: ObjectId("640000000000000000000001"),
  guardianId: ObjectId("710000000000000000000001"),
  relationship: "MOTHER",
  isPrimary: true
}

// Optional read-optimized snapshot, but only if historical guardian details
// are required:
{
  admissionNumber: "ADM-001",
  guardians: [
    {
      guardianId: ObjectId("710000000000000000000001"),
      relationship: "MOTHER",
      isPrimary: true,
      fullNameSnapshot: "Kiran Patel"
    }
  ]
}
```

## Question 42 — Schema design — model a new fee feature safely
**Collection / context:** No fee collection schema is defined in Setup.js; design exercise only
**Relevant fields:** Potential entities: fee structure, student fee obligation, payment; use schoolId and ObjectId references
**Sample documents / setup:**

```javascript
Illustrative requirements:
- A school defines fee components by academic year and class.
- Each student receives an amount due.
- Payments can be partial and multiple.
- Payment records must be auditable.
- Fees and payments are queried by student, school, and academic year.
```

**Task:** Design collections and document shapes for the requirements. Decide what to embed and what to reference; identify unique keys and indexes.
**Expected result:** A coherent model supports partial payments, history, school isolation, and efficient student balance queries.
**Constraints:** These are proposed design entities only; Setup.js does not define feeStructures, studentFees, or payments documents. Label assumptions.
### Answer

```javascript
/*
  Proposed collections:
  feeStructures: school/class/academicYear fee components
  studentFees: one obligation per student/year/class
  payments: append-only auditable payment history
*/

// feeStructures
{
  schoolId: ObjectId("650000000000000000000001"),
  academicYear: "2026-2027",
  classId: ObjectId("690000000000000000000001"),
  components: [
    { name: "Tuition", amount: 10000 },
    { name: "Transport", amount: 3000 }
  ],
  isActive: true
}

// studentFees
{
  schoolId: ObjectId("650000000000000000000001"),
  studentId: ObjectId("640000000000000000000001"),
  academicYear: "2026-2027",
  classId: ObjectId("690000000000000000000001"),
  feeStructureId: ObjectId("720000000000000000000001"),
  totalDue: 13000,
  totalPaid: 5000,
  balanceDue: 8000,
  status: "PARTIAL"
}

// payments
{
  schoolId: ObjectId("650000000000000000000001"),
  studentFeeId: ObjectId("720000000000000000000002"),
  studentId: ObjectId("640000000000000000000001"),
  academicYear: "2026-2027",
  amount: 5000,
  method: "UPI",
  receiptNumber: "RCPT-2026-001",
  paidAt: ISODate("2026-12-10T00:00:00Z"),
  createdBy: ObjectId("640000000000000000000010")
}

/*
  Unique indexes:
  feeStructures: {schoolId:1, academicYear:1, classId:1}
  studentFees: {schoolId:1, studentId:1, academicYear:1} (unique)
  payments: {schoolId:1, receiptNumber:1} (unique)

  Query indexes:
  studentFees: {schoolId:1, studentId:1, academicYear:1}
  payments: {studentFeeId:1, paidAt:-1}
*/
```

## Question 43 — Schema validation with $jsonSchema
**Collection / context:** subjects (disposable validated collection)
**Relevant fields:** schoolId:ObjectId; name:String; code:String; isActive:Boolean; createdAt:Date; updatedAt:Date
**Sample documents / setup:**

```javascript
Valid example:
{schoolId:ObjectId("650000000000000000000001"),name:"Mathematics",code:"MATH",isActive:true,createdAt:ISODate("2026-01-01"),updatedAt:ISODate("2026-01-01")}
Invalid example:
{schoolId:"not-an-objectid",name:42,code:"",isActive:"yes"}
```

**Task:** Create a collection validator requiring schoolId:ObjectId, name:String, code:String, isActive:Boolean, and BSON Date timestamps. Require name and code to be non-empty strings using supported schema constraints.
**Expected result:** Valid documents are accepted and invalid type/missing-field documents are rejected under the selected validation action.
**Constraints:** Use a disposable collection. Explain validationLevel and validationAction; do not confuse query predicate $jsonSchema with collection validation.
### Answer

```javascript
const subjectValidator = {
  $jsonSchema: {
    bsonType: "object",
    required: ["schoolId", "name", "code", "isActive", "createdAt", "updatedAt"],
    properties: {
      schoolId: { bsonType: "objectId" },
      name: { bsonType: "string", minLength: 1 },
      code: { bsonType: "string", minLength: 1 },
      isActive: { bsonType: "bool" },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" }
    }
  }
}

db.createCollection("validatedSubjects", {
  validator: subjectValidator,
  validationLevel: "strict",
  validationAction: "error"
})

// Accepts a valid document
db.validatedSubjects.insertOne({
  schoolId: ObjectId("650000000000000000000001"),
  name: "Mathematics",
  code: "MATH",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
})

// Rejects an invalid document
db.validatedSubjects.insertOne({
  schoolId: "not-an-objectid",
  name: 42,
  code: "",
  isActive: "yes"
})
```

# Part F — Transactions, sessions, atomicity, and bulk operations
## Question 44 — Session and multi-document transaction
**Collection / context:** libraryBooks and bookLoans
**Relevant fields:** libraryBooks.availableCopies; bookLoans.bookId/studentId/status/issuedAt/dueDate/fineAmount
**Sample documents / setup:**

```javascript
libraryBooks: {_id:ObjectId("6A000000000000000000000001"),availableCopies:3}
bookLoans: collection initially has no matching new loan.
```

**Task:** Start a session and transaction to issue a book: decrement availableCopies only if positive, insert a corresponding ISSUED bookLoans document, and commit both changes together.
**Expected result:** Either both the inventory decrement and loan insert commit, or neither does.
**Constraints:** Requires a replica set or supported sharded deployment. Use the same session for every operation and abort on failure.
### Answer

```javascript
const session = db.getMongo().startSession()
const sessionDb = session.getDatabase("school_management")

try {
  session.startTransaction({
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority", j: true }
  })

  const inventory = sessionDb.libraryBooks.findOneAndUpdate(
    { _id: ObjectId("6A000000000000000000000001"), availableCopies: { $gt: 0 } },
    {
      $inc: { availableCopies: -1 },
      $set: { updatedAt: new Date() }
    },
    { returnDocument: "after", upsert: false }
  )

  if (!inventory) {
    throw new Error("No copy is available")
  }

  sessionDb.bookLoans.insertOne({
    bookId: ObjectId("6A000000000000000000000001"),
    studentId: ObjectId("640000000000000000000001"),
    status: "ISSUED",
    issuedAt: new Date(),
    dueDate: ISODate("2026-12-15T00:00:00Z"),
    fineAmount: 0
  })

  session.commitTransaction()
  print("Book issued successfully")
} catch (error) {
  session.abortTransaction()
  print("Transaction aborted:", error.message)
} finally {
  session.endSession()
}
```

## Question 45 — Transaction rollback and failure handling
**Collection / context:** libraryBooks and bookLoans
**Relevant fields:** availableCopies; loan fields
**Sample documents / setup:**

```javascript
libraryBooks: {_id:ObjectId("6A000000000000000000000001"),availableCopies:2}
Attempted loan: {bookId:ObjectId("6A000000000000000000000001"),studentId:ObjectId("640000000000000000000001"),status:"ISSUED"}
```

**Task:** Simulate a failure after changing inventory but before the loan operation completes. Demonstrate that aborting the transaction restores the original inventory value and leaves no loan.
**Expected result:** After abort, availableCopies remains 2 and no new loan exists.
**Constraints:** Run only in a disposable replica-set database. Handle errors and always end the session.
### Answer

```javascript
const session = db.getMongo().startSession()
const sessionDb = session.getDatabase("school_management")

try {
  session.startTransaction()

  sessionDb.libraryBooks.updateOne(
    { _id: ObjectId("6A000000000000000000000001") },
    { $inc: { availableCopies: -1 } }
  )

  throw new Error("Simulated failure before loan insertion")
} catch (error) {
  session.abortTransaction()
  print("Rolled back:", error.message)
} finally {
  session.endSession()
}

db.libraryBooks.findOne({ _id: ObjectId("6A000000000000000000000001") })
db.bookLoans.find({
  bookId: ObjectId("6A000000000000000000000001"),
  studentId: ObjectId("640000000000000000000001"),
  status: "ISSUED"
})
```

## Question 46 — Atomicity of a single-document conditional update
**Collection / context:** libraryBooks
**Relevant fields:** _id; availableCopies:Number; updatedAt:Date
**Sample documents / setup:**

```javascript
{_id:ObjectId("6A000000000000000000000001"),availableCopies:1}
```

**Task:** Perform a concurrency-safe decrement only when availableCopies is greater than zero. Show how the matched/modified result distinguishes success from no stock.
**Expected result:** At most one successful update can consume the final available copy; the value never becomes negative through this operation.
**Constraints:** Use one atomic conditional update on the same document; do not implement read-then-write in separate client steps.
### Answer

```javascript
const result = db.libraryBooks.updateOne(
  {
    _id: ObjectId("6A000000000000000000000001"),
    availableCopies: { $gt: 0 }
  },
  {
    $inc: { availableCopies: -1 },
    $set: { updatedAt: new Date() }
  }
)

print("matched:", result.matchedCount)
print("modified:", result.modifiedCount)

// If matchedCount is 1, this update consumed a copy.
// If matchedCount is 0, no copy was available.
```

## Question 47 — BulkWrite — mixed ordered operations
**Collection / context:** subjects
**Relevant fields:** schoolId; code; name; isActive
**Sample documents / setup:**

```javascript
Initial:
{schoolId:ObjectId("650000000000000000000001"),code:"MATH",name:"Mathematics",isActive:true}
{schoolId:ObjectId("650000000000000000000001"),code:"SCI",name:"Science",isActive:true}
```

**Task:** Use bulkWrite to update MATH, deactivate SCI, insert ART, and upsert ENG. Use ordered execution and inspect the bulk result.
**Expected result:** All operations run in sequence when no error interrupts the ordered batch.
**Constraints:** Use the collection bulkWrite API and a disposable dataset. Ensure the upsert creates a complete document.
### Answer

```javascript
const now = new Date()

const result = db.subjects.bulkWrite([
  {
    updateOne: {
      filter: { schoolId: ObjectId("650000000000000000000001"), code: "MATH" },
      update: { $set: { name: "Advanced Mathematics", updatedAt: now } }
    }
  },
  {
    updateOne: {
      filter: { schoolId: ObjectId("650000000000000000000001"), code: "SCI" },
      update: { $set: { isActive: false, updatedAt: now } }
    }
  },
  {
    insertOne: {
      document: {
        schoolId: ObjectId("650000000000000000000001"),
        code: "ART",
        name: "Art",
        isActive: true,
        createdAt: now,
        updatedAt: now
      }
    }
  },
  {
    updateOne: {
      filter: { schoolId: ObjectId("650000000000000000000001"), code: "ENG" },
      update: {
        $set: { name: "English", isActive: true, updatedAt: now },
        $setOnInsert: { schoolId: ObjectId("650000000000000000000001"), code: "ENG", createdAt: now }
      },
      upsert: true
    }
  }
], { ordered: true })

printjson(result)
```

## Question 48 — BulkWrite — unordered operations and partial errors
**Collection / context:** libraryBooks
**Relevant fields:** isbn; category; availableCopies
**Sample documents / setup:**

```javascript
Test records:
{isbn:"ISBN-A",category:"Science",availableCopies:2}
{isbn:"ISBN-B",category:"Language",availableCopies:3}
```

**Task:** Run an unordered bulk batch with independent updates and inserts, deliberately including one duplicate-key error. Inspect which operations succeeded and how the result reports errors.
**Expected result:** Independent operations can continue after an individual error in unordered mode; the result exposes partial failures.
**Constraints:** Use a unique index in a disposable collection and explain ordered versus unordered behaviour.
### Answer

```javascript
db.libraryBooks_ttl_test.createIndex({ isbn: 1 }, { unique: true })

try {
  const result = db.libraryBooks_ttl_test.bulkWrite([
    { updateOne: {
        filter: { isbn: "ISBN-A" },
        update: { $set: { availableCopies: 5 } }
    }},
    { insertOne: {
        document: { isbn: "ISBN-A", category: "Duplicate", availableCopies: 1 }
    }},
    { updateOne: {
        filter: { isbn: "ISBN-B" },
        update: { $set: { category: "Reference" } }
    }},
    { insertOne: {
        document: { isbn: "ISBN-C", category: "History", availableCopies: 4 }
    }}
  ], { ordered: false })

  printjson(result)
} catch (error) {
  print("Partial bulk result:", error.message)
  printjson(error.result)
}
```

# Part G — Change streams and consistency controls
## Question 49 — Change streams — watch collection changes
**Collection / context:** subjects
**Relevant fields:** _id; schoolId; name; code; isActive
**Sample documents / setup:**

```javascript
Watch target: disposable subjects_watch_test collection.
Example change: {operationType:"insert",fullDocument:{name:"Art",code:"ART"}}
```

**Task:** Open a change stream on the disposable collection, insert a document, update it, and delete it. Capture operationType and relevant document/key fields for each event.
**Expected result:** Events are observed for insert, update, and delete operations while the stream is active.
**Constraints:** Change streams require a replica set or sharded cluster. Close the cursor cleanly; do not watch production data.
### Answer

```javascript
const watchDb = db.getSiblingDB("school_management")
const watchCollection = watchDb.subjects_watch_test

const changeStream = watchCollection.watch()

const insertResult = watchCollection.insertOne({ name: "Art", code: "ART", isActive: true })
const updateResult = watchCollection.updateOne(
  { _id: insertResult.insertedId },
  { $set: { name: "Visual Art" } }
)
watchCollection.deleteOne({ _id: insertResult.insertedId })

try {
  while (changeStream.hasNext()) {
    const event = changeStream.next()
    printjson({
      operationType: event.operationType,
      documentKey: event.documentKey,
      fullDocument: event.fullDocument
    })
  }
} finally {
  changeStream.close()
}
```

## Question 50 — Change stream pipeline filtering and resume token
**Collection / context:** subjects (disposable watch collection)
**Relevant fields:** code; isActive
**Sample documents / setup:**

```javascript
Change events include operationType, ns, documentKey, fullDocument, and _id resume token.
```

**Task:** Watch only update and insert events for a specific namespace, save a resume token, stop the stream, then resume from the saved token after another test change.
**Expected result:** Only matching events are delivered, and the resumed stream continues from the stored position where supported.
**Constraints:** Do not treat a resume token as a timestamp. Handle invalidate events and token expiration/history loss.
### Answer

```javascript
const collection = db.subjects_watch_test
let resumeToken

const pipeline = [
  {
    $match: {
      "ns.coll": "subjects_watch_test",
      operationType: { $in: ["insert", "update"] }
    }
  }
]

let stream = collection.watch(pipeline)

collection.insertOne({ code: "TEMP1", isActive: true })

if (stream.hasNext()) {
  const event = stream.next()
  resumeToken = event._id
  printjson(event)
  stream.close()
}

collection.insertOne({ code: "TEMP2", isActive: true })

if (resumeToken) {
  stream = collection.watch(pipeline, { resumeAfter: resumeToken })
  try {
    if (stream.hasNext()) printjson(stream.next())
  } finally {
    stream.close()
  }
}
```

## Question 51 — Write concern — acknowledged durability trade-off
**Collection / context:** subjects (disposable collection)
**Relevant fields:** schoolId; code; name
**Sample documents / setup:**

```javascript
Insert test document:
{schoolId:ObjectId("650000000000000000000001"),code:"OPS01",name:"Operations Test"}
```

**Task:** Execute equivalent test writes using acknowledged default concern and a stronger majority write concern with journaling settings appropriate to the deployment. Compare acknowledgements and discuss durability/latency trade-offs.
**Expected result:** Both writes should report their acknowledgement state; the stronger setting requests stronger replication acknowledgement.
**Constraints:** Use a test deployment. Do not claim a write concern guarantees survival of every conceivable failure.
### Answer

```javascript
const testCollection = db.subjects_write_concern_test

const acknowledged = testCollection.insertOne(
  { schoolId: ObjectId("650000000000000000000001"), code: "OPS01", name: "Operations Test" },
  { writeConcern: { w: 1, j: true } }
)

const majority = testCollection.insertOne(
  { schoolId: ObjectId("650000000000000000000001"), code: "OPS02", name: "Operations Majority Test" },
  { writeConcern: { w: "majority", j: true, wtimeout: 5000 } }
)

printjson({ acknowledged: acknowledged, majority: majority })
```

## Question 52 — Read concern — consistency level comparison
**Collection / context:** subjects (replica-set practice environment)
**Relevant fields:** schoolId; code; name
**Sample documents / setup:**

```javascript
Test record:
{schoolId:ObjectId("650000000000000000000001"),code:"CONS01",name:"Consistency Test"}
```

**Task:** Read a test record using local and majority read concerns in a replica-set environment. Describe what each read concern guarantees and its limitations.
**Expected result:** Your comparison correctly distinguishes visibility/consistency guarantees and does not equate majority with linearizable reads.
**Constraints:** Use a replica set and supported read concern levels. State the deployment and topology.
### Answer

```javascript
db.subjects_read_concern_test.insertOne({
  schoolId: ObjectId("650000000000000000000001"),
  code: "CONS01",
  name: "Consistency Test"
})

const localDocument = db.subjects_read_concern_test.findOne(
  { code: "CONS01" },
  {},
  { readConcern: { level: "local" } }
)

const majorityDocument = db.subjects_read_concern_test.findOne(
  { code: "CONS01" },
  {},
  { readConcern: { level: "majority" } }
)

printjson({ localDocument, majorityDocument })
```

## Question 53 — Read/write concern with session transaction
**Collection / context:** libraryBooks and bookLoans
**Relevant fields:** availableCopies; bookId; studentId; status
**Sample documents / setup:**

```javascript
Test state:
libraryBooks: {_id:ObjectId("6A000000000000000000000001"),availableCopies:2}
bookLoans: no matching test loan.
```

**Task:** Run a transaction using a session with an explicitly selected read concern, write concern, and read preference supported for transactions. Explain why the combination is chosen.
**Expected result:** Inventory and loan remain transactionally consistent, with the selected durability/read guarantees.
**Constraints:** Use replica-set or supported sharded deployment. Follow server-version restrictions for transaction concern settings.
### Answer

```javascript
const session = db.getMongo().startSession()
const sessionDb = session.getDatabase("school_management")

try {
  session.startTransaction({
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority", j: true },
    readPreference: { mode: "primary" }
  })

  sessionDb.libraryBooks.updateOne(
    { _id: ObjectId("6A000000000000000000000001"), availableCopies: { $gt: 0 } },
    { $inc: { availableCopies: -1 } }
  )

  sessionDb.bookLoans.insertOne({
    bookId: ObjectId("6A000000000000000000000001"),
    studentId: ObjectId("640000000000000000000001"),
    status: "ISSUED",
    issuedAt: new Date()
  })

  session.commitTransaction()
} catch (error) {
  session.abortTransaction()
  print(error)
} finally {
  session.endSession()
}
```

## Coverage 54 — Create and modify a collection
**Collection / context:** disposable coverageSchools
**Relevant fields:** name:String, isActive:Boolean
**Task:** Create a disposable collection with $jsonSchema validation, then modify the collection's validation level and action using collMod.
**Expected result:** Invalid documents are rejected or accepted according to the selected validation policy.
**Constraints:** Use createCollection() and collMod() only on a disposable collection.
### Answer

```javascript
db.createCollection("coverageSchools", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "isActive"],
      properties: {
        name: { bsonType: "string", minLength: 1 },
        isActive: { bsonType: "bool" }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
})

db.runCommand({
  collMod: "coverageSchools",
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "isActive"],
      properties: {
        name: { bsonType: "string", minLength: 1 },
        isActive: { bsonType: "bool" }
      }
    }
  },
  validationLevel: "moderate",
  validationAction: "warn"
})
```

## Coverage 55 — Partial and hidden indexes
**Collection / context:** studentAttendances
**Relevant fields:** schoolId, status, date
**Task:** Create a partial index for ABSENT attendance records and a hidden compound index for the main workload.
**Expected result:** The partial index excludes other statuses, and the hidden index remains present but unavailable to the query planner.
**Constraints:** Use partialFilterExpression, test with explain(), and remove only disposable indexes.
### Answer

```javascript
db.studentAttendances.createIndex(
  { schoolId: 1, date: 1 },
  {
    name: "absent_school_date",
    partialFilterExpression: { status: "ABSENT" }
  }
)

db.studentAttendances.createIndex(
  { schoolId: 1, status: 1, date: 1 },
  { name: "main_hidden_index", hidden: true }
)

db.studentAttendances.find({
  schoolId: ObjectId("650000000000000000000001"),
  status: "ABSENT",
  date: { $gte: ISODate("2026-12-01") }
}).explain("executionStats")

db.studentAttendances.dropIndex("absent_school_date")
db.studentAttendances.dropIndex("main_hidden_index")
```

## Coverage 56 — Query plan cache and index hints
**Collection / context:** bookLoans
**Relevant fields:** schoolId, status, dueDate
**Task:** Inspect a plan, compare a hinted plan with an unhinted plan, and clear the plan cache if supported.
**Expected result:** The comparison explains key use and shows that hints are diagnostic rather than permanent tuning guarantees.
**Constraints:** Use explain("executionStats"), hint(), and the collection plan-cache API only in a test database.
### Answer

```javascript
const workload = {
  schoolId: ObjectId("650000000000000000000001"),
  status: "ISSUED"
}

const indexName = "school_status_dueDate_hint"
db.bookLoans.createIndex(
  { schoolId: 1, status: 1, dueDate: 1 },
  { name: indexName }
)

db.bookLoans.find(workload).explain("executionStats")
db.bookLoans.find(workload).hint(indexName).explain("executionStats")

if (typeof db.bookLoans.getPlanCache === "function") {
  db.bookLoans.getPlanCache().list()
  db.bookLoans.getPlanCache().clear()
}

db.bookLoans.dropIndex(indexName)
```
