# MongoDB Level 1 and Level 2 Methods

## Insert Methods

- `insertOne()` - Inserts one document.
- `insertMany()` - Inserts multiple documents.

## Read Methods

- `find()` - Finds documents and returns a cursor.
- `findOne()` - Returns at most one matching document.
- `projection` - Selects which fields are returned.
- `sort()` - Sorts cursor results.
- `limit()` - Limits the number of returned documents.
- `skip()` - Skips a number of documents, used for pagination.
- `toArray()` - Converts a cursor into an array.
- `forEach()` - Iterates through cursor documents.
- `distinct()` - Returns unique field values.
- `collation()` - Controls case, accent, and locale-aware text comparison and sorting.

## Comparison Operators

- `$eq` - Matches values equal to a specified value.
- `$ne` - Matches values not equal to a specified value.
- `$gt` - Matches values greater than a specified value.
- `$gte` - Matches values greater than or equal to a specified value.
- `$lt` - Matches values less than a specified value.
- `$lte` - Matches values less than or equal to a specified value.
- `$in` - Matches any value from a specified array.
- `$nin` - Matches none of the values from a specified array.

## Logical Operators

- `$and` - Requires all conditions to match.
- `$or` - Requires at least one condition to match.
- `$nor` - Requires none of the conditions to match.
- `$not` - Matches values that do not satisfy a comparison expression.

## Element and Evaluation Operators

- `$exists` - Checks whether a field exists.
- `$type` - Checks a field's BSON data type.
- `$regex` - Matches text using a regular expression.
- `$mod` - Matches values based on division remainder.
- `$expr` - Compares fields or values using an expression.

## Update Methods

- `updateOne()` - Updates at most one matching document.
- `updateMany()` - Updates every matching document.
- `replaceOne()` - Replaces the entire matching document.
- `findOneAndUpdate()` - Finds, updates, and returns one document according to `returnDocument`.

## Update Operators

- `$set` - Changes a field or adds a new field.
- `$inc` - Increases or decreases a numeric field.
- `$unset` - Removes a field.
- `$mul` - Multiplies a numeric field.

## Delete Methods

- `deleteOne()` - Deletes at most one matching document.
- `deleteMany()` - Deletes every matching document.
- `findOneAndDelete()` - Finds and deletes one document, then returns it.

## Count Methods

- `countDocuments()` - Returns an exact count matching a filter.
- `estimatedDocumentCount()` - Returns an approximate collection-wide count.

## Index Methods

- `createIndex()` - Creates an index.
- Unique index - Prevents duplicate values in an indexed field.

## BSON and Date Helpers

- `ObjectId()` - Represents a MongoDB ObjectId.
- `new Date()` - Creates a BSON Date for the current date and time.

# MongoDB Level 2 Methods

## Level 2 Query Methods

- `aggregate()` - Runs an aggregation pipeline against a collection.
- `createIndex()` - Creates an index.
- `$text` - Searches text-indexed fields.
- `$jsonSchema` - Applies a JSON Schema predicate to documents.

## Array Query Operators

- `$elemMatch` - Matches an array element that satisfies all specified conditions.
- `$all` - Matches arrays containing every specified value.
- `$size` - Matches arrays containing exactly the specified number of elements.
- `$push` - Adds a value to an array.
- `$pull` - Removes array elements equal to or matching a condition.
- `$pullAll` - Removes array elements matching values in a supplied array.
- `$pop` - Removes the first or last array element.
- `$addToSet` - Adds a value to an array only if it is not already present.
- `$each` - Adds multiple values with `$push` or `$addToSet`.

## Advanced Update Operators

- `$rename` - Renames a field and preserves its value.
- `$min` - Updates a field only when the supplied value is smaller.
- `$max` - Updates a field only when the supplied value is larger.
- `$currentDate` - Sets a field to the server's current date and time.
- `$setOnInsert` - Sets fields only when an upsert inserts a document.
- Upsert - Updates a matching document or inserts one when no match exists.

## Positional Array Update Operators

- `$` - Updates the first array element matched in the query.
- `$[]` - Updates every element in an array.
- `$[identifier]` - Updates array elements selected by a named `arrayFilters` condition.
- `arrayFilters` - Supplies conditions for filtered positional updates.

## Regular Expression Elements

- `/pattern/i` - Makes regular-expression matching case-insensitive.
- `^` - Anchors a match to the start of a string.
- `$` - Anchors a match to the end of a string.
- `[a-z]` - Matches a character from a character set.
- `[0-9]` - Matches a digit.
- `+` - Matches one or more occurrences.
- `*` - Matches zero or more occurrences.
- `?` - Matches zero or one occurrence.
- `\.` - Matches a literal dot.

## Aggregation Pipeline Stages

- `$match` - Filters documents in a pipeline.
- `$project` - Includes, excludes, or reshapes fields.
- `$group` - Groups documents and calculates accumulator values.
- `$sort` - Sorts pipeline documents.
- `$skip` - Skips pipeline documents.
- `$limit` - Limits pipeline documents.
- `$count` - Returns the number of pipeline documents.
- `$unwind` - Outputs one document for each array element.
- `$addFields` - Adds or replaces fields while retaining existing fields.
- `$set` - Aggregation-stage alias for `$addFields`.
- `$lookup` - Joins documents from another collection.
- `$sortByCount` - Groups values and sorts by descending frequency.

## Aggregation Accumulators

- `$sum` - Adds numeric values or counts documents.
- `$avg` - Calculates an average.
- `$min` - Returns a minimum value.
- `$max` - Returns a maximum value.

## Aggregation Conditional Expressions

- `$cond` - Returns a value based on a true or false condition.
- `$ifNull` - Returns a fallback when a value is null or missing.
- `$switch` - Returns a value from the first matching branch.

## Date Aggregation Expressions

- `$year` - Extracts the year from a BSON Date.
- `$month` - Extracts the month number from a BSON Date.
- `$dayOfMonth` - Extracts the day of the month from a BSON Date.

## String Aggregation Expressions

- `$trim` - Removes whitespace from both ends of a string.
- `$toLower` - Converts a string to lowercase.
- `$concat` - Concatenates strings or string expressions.

## Array Aggregation Expressions

- `$size` - Returns the number of array elements.
- `$in` - Checks whether a value exists in an array.
- `$slice` - Returns a positioned subset of an array.
- `$arrayElemAt` - Returns an array element at a specified index.
- `$ifNull` - Supplies a fallback for a null or missing array field.

## Arithmetic Aggregation Expressions

- `$subtract` - Subtracts one expression or value from another.
