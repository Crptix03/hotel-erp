const TESTS = [
    {
        "id": "AUTH-01",
        "title": "Manager logs in",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"manager@gezana.local\", \"password\": \"Manager@123\"}",
        "name": "login",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "Manager"
            ],
            [
                "$.name",
                "eq",
                "Hotel Manager"
            ],
            [
                "$.token",
                "exists",
                null
            ]
        ],
        "section": "AUTH: login, tokens and roles"
    },
    {
        "id": "AUTH-02",
        "title": "Front desk logs in",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"frontdesk@gezana.local\", \"password\": \"Front@123\"}",
        "name": "login2",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "FrontDesk"
            ],
            [
                "$.name",
                "eq",
                "Front Desk"
            ]
        ],
        "section": null
    },
    {
        "id": "AUTH-03",
        "title": "Wrong password",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"manager@gezana.local\", \"password\": \"nope\"}",
        "name": null,
        "status": 401,
        "code": "Auth.InvalidCredentials",
        "checks": [],
        "section": null
    },
    {
        "id": "AUTH-04",
        "title": "Unknown email gets the same answer as a wrong password",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"nobody@gezana.local\", \"password\": \"Manager@123\"}",
        "name": null,
        "status": 401,
        "code": "Auth.InvalidCredentials",
        "checks": [],
        "section": null
    },
    {
        "id": "AUTH-05",
        "title": "Empty email",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"\", \"password\": \"x\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "AUTH-06",
        "title": "Who am I (manager)",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Hotel Manager"
            ],
            [
                "$.role",
                "eq",
                "Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "AUTH-07",
        "title": "Who am I (front desk)",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "FrontDesk"
            ]
        ],
        "section": null
    },
    {
        "id": "AUTH-08",
        "title": "No token",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [
            [
                "$.traceId",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "AUTH-09",
        "title": "A made-up token",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "bad",
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-01",
        "title": "List (4 seeded)",
        "method": "GET",
        "path": "/api/amenities",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                4
            ]
        ],
        "section": "AMENITIES"
    },
    {
        "id": "AM-02",
        "title": "Add an amenity",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "m",
        "body": "{\"name\": \"Air conditioning\", \"category\": \"Room\"}",
        "name": "amenNew",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Air conditioning"
            ]
        ],
        "section": null
    },
    {
        "id": "AM-03",
        "title": "Same name again",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "m",
        "body": "{\"name\": \"Air conditioning\", \"category\": \"Room\"}",
        "name": null,
        "status": 409,
        "code": "Amenity.Duplicate",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-04",
        "title": "Front desk may not add",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "f",
        "body": "{\"name\": \"Sauna\", \"category\": \"Spa\"}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-05",
        "title": "Empty name",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "m",
        "body": "{\"name\": \"\", \"category\": \"Room\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-06",
        "title": "Edit it",
        "method": "PUT",
        "path": "/api/amenities/{{amenNew.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Air conditioning\", \"category\": \"Comfort\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.category",
                "eq",
                "Comfort"
            ]
        ],
        "section": null
    },
    {
        "id": "AM-07",
        "title": "Edit an amenity that does not exist",
        "method": "PUT",
        "path": "/api/amenities/99999",
        "auth": "m",
        "body": "{\"name\": \"X\", \"category\": \"Y\"}",
        "name": null,
        "status": 404,
        "code": "Amenity.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-08",
        "title": "Delete it",
        "method": "DELETE",
        "path": "/api/amenities/{{amenNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "AM-09",
        "title": "Delete it again",
        "method": "DELETE",
        "path": "/api/amenities/{{amenNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Amenity.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AM-10",
        "title": "List is back to 4",
        "method": "GET",
        "path": "/api/amenities",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "RT-01",
        "title": "List (Standard, Deluxe, Suite)",
        "method": "GET",
        "path": "/api/room-types",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                3
            ]
        ],
        "section": "ROOM TYPES"
    },
    {
        "id": "RT-02",
        "title": "Get Standard",
        "method": "GET",
        "path": "/api/room-types/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Standard"
            ],
            [
                "$.baseRate",
                "eq",
                1500
            ],
            [
                "$.amenities",
                "len",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "RT-03",
        "title": "Add \"Family\" with 3 amenities",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "m",
        "body": "{\"name\": \"Family\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 4000, \"amenityIds\": [1, 2, 3]}",
        "name": "rtNew",
        "status": 201,
        "code": null,
        "checks": [
            [
                "header:location",
                "exists",
                null
            ],
            [
                "$.amenities",
                "len",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "RT-04",
        "title": "Same name again",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "m",
        "body": "{\"name\": \"Family\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 1500, \"amenityIds\": [1]}",
        "name": null,
        "status": 409,
        "code": "RoomType.Duplicate",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-05",
        "title": "An amenity that does not exist",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "m",
        "body": "{\"name\": \"Ghost\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 1500, \"amenityIds\": [999]}",
        "name": null,
        "status": 400,
        "code": "RoomType.UnknownAmenity",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-06",
        "title": "Room type that does not exist",
        "method": "GET",
        "path": "/api/room-types/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RoomType.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-07",
        "title": "Empty name",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "m",
        "body": "{\"name\": \"\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 1500, \"amenityIds\": [1]}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-08",
        "title": "Zero beds",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "m",
        "body": "{\"name\": \"NoBeds\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 0, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 1500, \"amenityIds\": [1]}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-09",
        "title": "Edit Family: 4 amenities, new rate",
        "method": "PUT",
        "path": "/api/room-types/{{rtNew.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Family\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 4500, \"amenityIds\": [1, 2, 3, 4]}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.amenities",
                "len",
                4
            ],
            [
                "$.baseRate",
                "eq",
                4500
            ]
        ],
        "section": null
    },
    {
        "id": "RT-10",
        "title": "Front desk may not add",
        "method": "POST",
        "path": "/api/room-types",
        "auth": "f",
        "body": "{\"name\": \"Nope\", \"description\": \"Test room type\", \"bedType\": \"Double\", \"bedCount\": 1, \"sizeSqm\": 22, \"maxAdults\": 2, \"maxChildren\": 1, \"viewType\": \"City\", \"smokingAllowed\": false, \"baseRate\": 1500, \"amenityIds\": [1]}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-11",
        "title": "Delete a room type that rooms use",
        "method": "DELETE",
        "path": "/api/room-types/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "RoomType.InUse",
        "checks": [],
        "section": null
    },
    {
        "id": "RT-12",
        "title": "Delete Family",
        "method": "DELETE",
        "path": "/api/room-types/{{rtNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RT-13",
        "title": "Family is gone",
        "method": "GET",
        "path": "/api/room-types/{{rtNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RoomType.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-01",
        "title": "List (one hotel)",
        "method": "GET",
        "path": "/api/properties",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                1
            ]
        ],
        "section": "PROPERTIES"
    },
    {
        "id": "PR-02",
        "title": "Get the demo hotel (8 rooms)",
        "method": "GET",
        "path": "/api/properties/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Gezana Demo Hotel"
            ],
            [
                "$.roomCount",
                "eq",
                8
            ]
        ],
        "section": null
    },
    {
        "id": "PR-03",
        "title": "Add a property (code is stored in capitals)",
        "method": "POST",
        "path": "/api/properties",
        "auth": "m",
        "body": "{\"code\": \"gdh2\", \"name\": \"Gezana Lakeside\", \"address\": \"Addis Ababa, Ethiopia\", \"isActive\": true}",
        "name": "propNew",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.code",
                "eq",
                "GDH2"
            ],
            [
                "header:location",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "PR-04",
        "title": "Same code in other capitals",
        "method": "POST",
        "path": "/api/properties",
        "auth": "m",
        "body": "{\"code\": \"Gdh2\", \"name\": \"Another\", \"address\": \"Addis Ababa, Ethiopia\", \"isActive\": true}",
        "name": null,
        "status": 409,
        "code": "Property.DuplicateCode",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-05",
        "title": "Property that does not exist",
        "method": "GET",
        "path": "/api/properties/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-06",
        "title": "Edit it",
        "method": "PUT",
        "path": "/api/properties/{{propNew.response.body.$.id}}",
        "auth": "m",
        "body": "{\"code\": \"GDH2\", \"name\": \"Gezana Lakeside Resort\", \"address\": \"Addis Ababa, Ethiopia\", \"isActive\": true}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Gezana Lakeside Resort"
            ]
        ],
        "section": null
    },
    {
        "id": "PR-07",
        "title": "Front desk may not add",
        "method": "POST",
        "path": "/api/properties",
        "auth": "f",
        "body": "{\"code\": \"XX1\", \"name\": \"Nope\", \"address\": \"Addis Ababa, Ethiopia\", \"isActive\": true}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-08",
        "title": "Empty code",
        "method": "POST",
        "path": "/api/properties",
        "auth": "m",
        "body": "{\"code\": \"\", \"name\": \"No code\", \"address\": \"Addis Ababa, Ethiopia\", \"isActive\": true}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-09",
        "title": "Delete a property that has rooms",
        "method": "DELETE",
        "path": "/api/properties/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "Property.HasRooms",
        "checks": [],
        "section": null
    },
    {
        "id": "PR-10",
        "title": "Delete the new property",
        "method": "DELETE",
        "path": "/api/properties/{{propNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RM-01",
        "title": "List all rooms (8)",
        "method": "GET",
        "path": "/api/rooms",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                8
            ],
            [
                "$[0].roomNo",
                "eq",
                "101"
            ]
        ],
        "section": "ROOMS"
    },
    {
        "id": "RM-02",
        "title": "Filter: hotel 1 and status Clean",
        "method": "GET",
        "path": "/api/rooms?propertyId=1&status=Clean",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                8
            ]
        ],
        "section": null
    },
    {
        "id": "RM-03",
        "title": "Filter: Deluxe rooms (3)",
        "method": "GET",
        "path": "/api/rooms?roomTypeId=2",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "RM-04",
        "title": "Unknown status in the filter",
        "method": "GET",
        "path": "/api/rooms?status=Banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Room.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-05",
        "title": "Summary: 8 clean",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Clean",
                "eq",
                8
            ],
            [
                "$.Occupied",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "RM-06",
        "title": "Get room id 1 (101)",
        "method": "GET",
        "path": "/api/rooms/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "101"
            ]
        ],
        "section": null
    },
    {
        "id": "RM-07",
        "title": "Add Deluxe room 204",
        "method": "POST",
        "path": "/api/rooms",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"roomTypeId\": 2, \"roomNo\": \"204\", \"floor\": 2}",
        "name": "roomNew",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ],
            [
                "header:location",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "RM-08",
        "title": "Same room number again",
        "method": "POST",
        "path": "/api/rooms",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"roomTypeId\": 2, \"roomNo\": \"204\", \"floor\": 2}",
        "name": null,
        "status": 409,
        "code": "Room.Duplicate",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-09",
        "title": "Property that does not exist",
        "method": "POST",
        "path": "/api/rooms",
        "auth": "m",
        "body": "{\"propertyId\": 99999, \"roomTypeId\": 2, \"roomNo\": \"900\", \"floor\": 9}",
        "name": null,
        "status": 400,
        "code": "Room.UnknownProperty",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-10",
        "title": "Room type that does not exist",
        "method": "POST",
        "path": "/api/rooms",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"roomTypeId\": 99999, \"roomNo\": \"901\", \"floor\": 9}",
        "name": null,
        "status": 400,
        "code": "Room.UnknownRoomType",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-11",
        "title": "Edit room 204 (floor 3)",
        "method": "PUT",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"roomTypeId\": 2, \"roomNo\": \"204\", \"floor\": 3}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.floor",
                "eq",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "RM-12",
        "title": "Mark it Dirty",
        "method": "PATCH",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}/status",
        "auth": "m",
        "body": "{\"status\": \"Dirty\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Dirty"
            ]
        ],
        "section": null
    },
    {
        "id": "RM-13",
        "title": "Summary: 8 clean, 1 dirty",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Clean",
                "eq",
                8
            ],
            [
                "$.Dirty",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "RM-14",
        "title": "Setting Occupied by hand",
        "method": "PATCH",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}/status",
        "auth": "m",
        "body": "{\"status\": \"Occupied\"}",
        "name": null,
        "status": 400,
        "code": "Room.CannotSetOccupied",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-15",
        "title": "Status \"Banana\"",
        "method": "PATCH",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}/status",
        "auth": "m",
        "body": "{\"status\": \"Banana\"}",
        "name": null,
        "status": 400,
        "code": "Room.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-16",
        "title": "Front desk marks it Clean (allowed)",
        "method": "PATCH",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}/status",
        "auth": "f",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "RM-17",
        "title": "Front desk may not edit a room",
        "method": "PUT",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}",
        "auth": "f",
        "body": "{\"propertyId\": 1, \"roomTypeId\": 2, \"roomNo\": \"204\", \"floor\": 2}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-18",
        "title": "Status change on a room that does not exist",
        "method": "PATCH",
        "path": "/api/rooms/99999/status",
        "auth": "m",
        "body": "{\"status\": \"Dirty\"}",
        "name": null,
        "status": 404,
        "code": "Room.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-19",
        "title": "Delete room 204",
        "method": "DELETE",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RM-20",
        "title": "Delete it again",
        "method": "DELETE",
        "path": "/api/rooms/{{roomNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Room.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RM-21",
        "title": "Get a room that does not exist",
        "method": "GET",
        "path": "/api/rooms/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Room.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-01",
        "title": "List (Bed & Breakfast, Room Only)",
        "method": "GET",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                2
            ],
            [
                "$[0].price",
                "eq",
                300
            ],
            [
                "$[1].rules",
                "len",
                1
            ]
        ],
        "section": "RATE PLANS"
    },
    {
        "id": "RP-02",
        "title": "Get Room Only and its long-stay rule",
        "method": "GET",
        "path": "/api/rate-plans/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.name",
                "eq",
                "Room Only"
            ],
            [
                "$.rules[0].ruleType",
                "eq",
                "LengthOfStay"
            ],
            [
                "$.rules[0].adjustmentValue",
                "eq",
                -10
            ]
        ],
        "section": null
    },
    {
        "id": "RP-03",
        "title": "Add the plan \"Half Board\"",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": "{\"name\": \"Half Board\", \"mealPlan\": \"HalfBoard\", \"price\": 700, \"validFrom\": \"2026-01-01\", \"validTo\": \"2030-12-31\"}",
        "name": "planNew",
        "status": 201,
        "code": null,
        "checks": [
            [
                "header:location",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "RP-04",
        "title": "Same name again",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": "{\"name\": \"Half Board\", \"mealPlan\": \"HalfBoard\", \"price\": 700, \"validFrom\": \"2026-01-01\", \"validTo\": \"2030-12-31\"}",
        "name": null,
        "status": 409,
        "code": "RatePlan.DuplicateName",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-05",
        "title": "Dates the wrong way round",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": "{\"name\": \"Broken\", \"mealPlan\": \"HalfBoard\", \"price\": 700, \"validFrom\": \"2030-12-31\", \"validTo\": \"2026-01-01\"}",
        "name": null,
        "status": 400,
        "code": "RatePlan.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-06",
        "title": "No dates at all",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": "{\"name\": \"Dateless\", \"mealPlan\": \"None\", \"price\": 0}",
        "name": null,
        "status": 400,
        "code": "RatePlan.DatesRequired",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-07",
        "title": "Edit the plan (price 750)",
        "method": "PUT",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Half Board\", \"mealPlan\": \"HalfBoard\", \"price\": 750, \"validFrom\": \"2026-01-01\", \"validTo\": \"2030-12-31\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.price",
                "eq",
                750
            ]
        ],
        "section": null
    },
    {
        "id": "RP-08",
        "title": "Plan that does not exist",
        "method": "GET",
        "path": "/api/rate-plans/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RatePlan.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-09",
        "title": "Front desk may not add a plan",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "f",
        "body": "{\"name\": \"Nope\", \"mealPlan\": \"HalfBoard\", \"price\": 700, \"validFrom\": \"2026-01-01\", \"validTo\": \"2030-12-31\"}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "RP-10",
        "title": "Empty name",
        "method": "POST",
        "path": "/api/rate-plans",
        "auth": "m",
        "body": "{\"name\": \"\", \"mealPlan\": \"HalfBoard\", \"price\": 700, \"validFrom\": \"2026-01-01\", \"validTo\": \"2030-12-31\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-01",
        "title": "Long stay: 7+ nights, 10% off",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 7, \"adjustmentType\": \"Percent\", \"adjustmentValue\": -10}",
        "name": "ruleLos",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.ruleType",
                "eq",
                "LengthOfStay"
            ]
        ],
        "section": "RATE RULES"
    },
    {
        "id": "RR-02",
        "title": "Weekend: 15% more",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Weekend\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 15}",
        "name": "ruleWk",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RR-03",
        "title": "Seasonal: +200 per night in March 2028",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Seasonal\", \"minNights\": 1, \"adjustmentType\": \"Fixed\", \"adjustmentValue\": 200, \"validFrom\": \"2028-03-01\", \"validTo\": \"2028-03-31\"}",
        "name": "ruleSe",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RR-04",
        "title": "Percent below -100",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 7, \"adjustmentType\": \"Percent\", \"adjustmentValue\": -150}",
        "name": null,
        "status": 400,
        "code": "RateRule.InvalidPercent",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-05",
        "title": "Max nights below min nights",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 7, \"adjustmentType\": \"Percent\", \"adjustmentValue\": -5, \"maxNights\": 3}",
        "name": null,
        "status": 400,
        "code": "RateRule.InvalidNights",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-06",
        "title": "Seasonal rule with no dates",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Seasonal\", \"minNights\": 1, \"adjustmentType\": \"Fixed\", \"adjustmentValue\": 100}",
        "name": null,
        "status": 400,
        "code": "RateRule.SeasonalNeedsDates",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-07",
        "title": "Unknown rule type",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Banana\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 5}",
        "name": null,
        "status": 400,
        "code": "RateRule.InvalidType",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-08",
        "title": "Unknown adjustment type",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 1, \"adjustmentType\": \"Banana\", \"adjustmentValue\": 5}",
        "name": null,
        "status": 400,
        "code": "RateRule.InvalidAdjustmentType",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-09",
        "title": "Valid-from after valid-to",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 5, \"validFrom\": \"2028-05-01\", \"validTo\": \"2028-04-01\"}",
        "name": null,
        "status": 400,
        "code": "RateRule.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-10",
        "title": "Rule on a plan that does not exist",
        "method": "POST",
        "path": "/api/rate-plans/99999/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Weekend\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 5}",
        "name": null,
        "status": 404,
        "code": "RatePlan.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-11",
        "title": "Edit the long-stay rule: 14+ nights, 15% off",
        "method": "PUT",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules/{{ruleLos.response.body.$.id}}",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 14, \"adjustmentType\": \"Percent\", \"adjustmentValue\": -15}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.minNights",
                "eq",
                14
            ]
        ],
        "section": null
    },
    {
        "id": "RR-12",
        "title": "The same rule under another plan",
        "method": "PUT",
        "path": "/api/rate-plans/1/rules/{{ruleLos.response.body.$.id}}",
        "auth": "m",
        "body": "{\"ruleType\": \"LengthOfStay\", \"minNights\": 14, \"adjustmentType\": \"Percent\", \"adjustmentValue\": -15}",
        "name": null,
        "status": 404,
        "code": "RateRule.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-13",
        "title": "The plan now has 3 rules",
        "method": "GET",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.rules",
                "len",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "RR-14",
        "title": "Delete the weekend rule",
        "method": "DELETE",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules/{{ruleWk.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RR-15",
        "title": "Delete it again",
        "method": "DELETE",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules/{{ruleWk.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RateRule.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-16",
        "title": "Front desk may not add a rule",
        "method": "POST",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}/rules",
        "auth": "f",
        "body": "{\"ruleType\": \"Weekend\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 5}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "RR-17",
        "title": "Delete the plan (its rules go with it)",
        "method": "DELETE",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RR-18",
        "title": "The plan is gone",
        "method": "GET",
        "path": "/api/rate-plans/{{planNew.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RatePlan.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-01",
        "title": "Standard + Room Only, 3 nights",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.nights",
                "eq",
                3
            ],
            [
                "$.total",
                "eq",
                4500
            ],
            [
                "$.averageNightly",
                "eq",
                1500
            ],
            [
                "$.breakdown",
                "len",
                3
            ]
        ],
        "section": "RATE QUOTES (March 2028: 1 March is a Wednesday, so 3 and 4 March are the Friday and Saturday nights)"
    },
    {
        "id": "QT-02",
        "title": "Standard + Bed & Breakfast, 3 nights",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=2&checkIn=2028-03-01&checkOut=2028-03-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                5400
            ],
            [
                "$.averageNightly",
                "eq",
                1800
            ]
        ],
        "section": null
    },
    {
        "id": "QT-03",
        "title": "Deluxe + Room Only, 6 nights (no long-stay discount)",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=2&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-07",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                15000
            ]
        ],
        "section": null
    },
    {
        "id": "QT-04",
        "title": "Deluxe + Room Only, 7 nights (10% off)",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=2&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                15750
            ],
            [
                "$.averageNightly",
                "eq",
                2250
            ]
        ],
        "section": null
    },
    {
        "id": "QT-05",
        "title": "Suite + Bed & Breakfast, 7 nights (that plan has no rules)",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=3&ratePlanId=2&checkIn=2028-03-01&checkOut=2028-03-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                37100
            ],
            [
                "$.averageNightly",
                "eq",
                5300
            ]
        ],
        "section": null
    },
    {
        "id": "QT-06",
        "title": "Check-out before check-in",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-05&checkOut=2028-03-01",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-07",
        "title": "Same day",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-05&checkOut=2028-03-05",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-08",
        "title": "Missing dates",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-09",
        "title": "Room type that does not exist",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=99999&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RoomType.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-10",
        "title": "Rate plan that does not exist",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=99999&checkIn=2028-03-01&checkOut=2028-03-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RatePlan.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-11",
        "title": "Dates outside the plan (2031)",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2031-01-01&checkOut=2031-01-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "RatePlan.NotValidForDates",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-12",
        "title": "Longer than 365 nights",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-01&checkOut=2029-04-01",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "QT-13",
        "title": "Add a weekend rule (+15%) to Room Only",
        "method": "POST",
        "path": "/api/rate-plans/1/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Weekend\", \"minNights\": 1, \"adjustmentType\": \"Percent\", \"adjustmentValue\": 15}",
        "name": "stackWk",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "QT-14",
        "title": "Add a seasonal rule (+200) for March 2028 to Room Only",
        "method": "POST",
        "path": "/api/rate-plans/1/rules",
        "auth": "m",
        "body": "{\"ruleType\": \"Seasonal\", \"minNights\": 1, \"adjustmentType\": \"Fixed\", \"adjustmentValue\": 200, \"validFrom\": \"2028-03-01\", \"validTo\": \"2028-03-31\"}",
        "name": "stackSe",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "QT-15",
        "title": "Stacked rules, 7 nights: weekday nights 1550, Friday and Saturday nights 1752.50",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                11255
            ],
            [
                "$.averageNightly",
                "eq",
                1607.86
            ],
            [
                "$.breakdown[0].rate",
                "eq",
                1550
            ],
            [
                "$.breakdown[2].rate",
                "eq",
                1752.5
            ],
            [
                "$.breakdown[3].rate",
                "eq",
                1752.5
            ]
        ],
        "section": null
    },
    {
        "id": "QT-16",
        "title": "Stacked rules, 6 nights (no long-stay discount)",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-07",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                10650
            ],
            [
                "$.averageNightly",
                "eq",
                1775
            ]
        ],
        "section": null
    },
    {
        "id": "QT-17",
        "title": "Delete the weekend rule",
        "method": "DELETE",
        "path": "/api/rate-plans/1/rules/{{stackWk.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "QT-18",
        "title": "Delete the seasonal rule",
        "method": "DELETE",
        "path": "/api/rate-plans/1/rules/{{stackSe.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "QT-19",
        "title": "Back to the plain price",
        "method": "GET",
        "path": "/api/rates/quote?roomTypeId=1&ratePlanId=1&checkIn=2028-03-01&checkOut=2028-03-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                4500
            ]
        ],
        "section": null
    },
    {
        "id": "GU-01",
        "title": "Add guest A (used for bookings from here on)",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"Abebe Kebede\", \"phone\": \"+251911000111\", \"email\": \"abebe@example.com\"}",
        "name": "guestA",
        "status": 201,
        "code": null,
        "checks": [
            [
                "header:location",
                "exists",
                null
            ],
            [
                "$.idDocuments",
                "len",
                0
            ]
        ],
        "section": "GUESTS AND ID DOCUMENTS"
    },
    {
        "id": "GU-02",
        "title": "Same name and phone in other capitals",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"ABEBE KEBEDE\", \"phone\": \"+251911000111\"}",
        "name": null,
        "status": 409,
        "code": "Guest.Duplicate",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-03",
        "title": "Bad email",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"Test Guest\", \"phone\": \"+251911000222\", \"email\": \"not-an-email\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-04",
        "title": "Empty name",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"\", \"phone\": \"+251911000333\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-05",
        "title": "Add guest g1 (a throw-away guest for the ID tests)",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"Mulu Alem\", \"phone\": \"+251933000555\", \"email\": \"mulu@example.com\"}",
        "name": "g1",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GU-06",
        "title": "Search by name",
        "method": "GET",
        "path": "/api/guests?q=mulu",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].fullName",
                "eq",
                "Mulu Alem"
            ]
        ],
        "section": null
    },
    {
        "id": "GU-07",
        "title": "Search by phone",
        "method": "GET",
        "path": "/api/guests?q=911",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].fullName",
                "eq",
                "Abebe Kebede"
            ]
        ],
        "section": null
    },
    {
        "id": "GU-08",
        "title": "Paging: 1 per page",
        "method": "GET",
        "path": "/api/guests?page=1&pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items",
                "len",
                1
            ],
            [
                "$.total",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "GU-09",
        "title": "Out-of-range paging is corrected",
        "method": "GET",
        "path": "/api/guests?page=0&pageSize=500",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.page",
                "eq",
                1
            ],
            [
                "$.pageSize",
                "eq",
                100
            ]
        ],
        "section": null
    },
    {
        "id": "GU-10",
        "title": "Edit g1 (new email)",
        "method": "PUT",
        "path": "/api/guests/{{g1.response.body.$.id}}",
        "auth": "m",
        "body": "{\"fullName\": \"Mulu Alem\", \"phone\": \"+251933000555\", \"email\": \"mulu.alem@example.com\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.email",
                "eq",
                "mulu.alem@example.com"
            ]
        ],
        "section": null
    },
    {
        "id": "GU-11",
        "title": "Guest that does not exist",
        "method": "GET",
        "path": "/api/guests/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Guest.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-12",
        "title": "Add a national ID (number is masked, not verified)",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET5550001111\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": "d1",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.idNumberMasked",
                "eq",
                "********1111"
            ],
            [
                "$.isVerified",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "GU-13",
        "title": "Same ID again",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET5550001111\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 409,
        "code": "IdDocument.Duplicate",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-14",
        "title": "Unknown ID type",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents",
        "auth": "m",
        "body": "{\"idType\": \"Library card\", \"idNumber\": \"L-001\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 400,
        "code": "IdDocument.InvalidType",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-15",
        "title": "An expired passport is saved but flagged",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents",
        "auth": "m",
        "body": "{\"idType\": \"Passport\", \"idNumber\": \"EP5550002222\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2020-01-01\"}",
        "name": "d2",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isExpired",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "GU-16",
        "title": "Verify the national ID",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d1.response.body.$.id}}/verify",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isVerified",
                "eq",
                true
            ],
            [
                "$.verifiedByName",
                "eq",
                "Hotel Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "GU-17",
        "title": "Verify the expired passport",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d2.response.body.$.id}}/verify",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "IdDocument.Expired",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-18",
        "title": "Change the ID number: verification is cancelled",
        "method": "PUT",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d1.response.body.$.id}}",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET5550003333\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isVerified",
                "eq",
                false
            ],
            [
                "$.idNumberMasked",
                "eq",
                "********3333"
            ]
        ],
        "section": null
    },
    {
        "id": "GU-19",
        "title": "Guest detail: 2 documents",
        "method": "GET",
        "path": "/api/guests/{{g1.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.idDocuments",
                "len",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "GU-20",
        "title": "ID document for a guest that does not exist",
        "method": "POST",
        "path": "/api/guests/99999/id-documents",
        "auth": "m",
        "body": "{\"idType\": \"Passport\", \"idNumber\": \"EP0000001\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 404,
        "code": "Guest.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-21",
        "title": "Verify an ID under the wrong guest",
        "method": "POST",
        "path": "/api/guests/{{guestA.response.body.$.id}}/id-documents/{{d1.response.body.$.id}}/verify",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "IdDocument.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-22",
        "title": "Front desk adds a passport (allowed)",
        "method": "POST",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents",
        "auth": "f",
        "body": "{\"idType\": \"Passport\", \"idNumber\": \"EP5550004444\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2031-01-01\"}",
        "name": "d3",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GU-23",
        "title": "Front desk may not delete an ID",
        "method": "DELETE",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d3.response.body.$.id}}",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-24",
        "title": "Front desk may not delete a guest",
        "method": "DELETE",
        "path": "/api/guests/{{g1.response.body.$.id}}",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "GU-25",
        "title": "Delete the expired passport",
        "method": "DELETE",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d2.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GU-26",
        "title": "Delete the third document",
        "method": "DELETE",
        "path": "/api/guests/{{g1.response.body.$.id}}/id-documents/{{d3.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GU-27",
        "title": "Delete g1 (no reservations)",
        "method": "DELETE",
        "path": "/api/guests/{{g1.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 204,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GU-28",
        "title": "g1 is gone",
        "method": "GET",
        "path": "/api/guests/{{g1.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Guest.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-01",
        "title": "Without prices: Standard 4, Deluxe 3, Suite 1, cheapest first",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.nights",
                "eq",
                7
            ],
            [
                "$.roomTypes",
                "len",
                3
            ],
            [
                "$.roomTypes[0].roomTypeName",
                "eq",
                "Standard"
            ],
            [
                "$.roomTypes[0].totalRooms",
                "eq",
                4
            ],
            [
                "$.roomTypes[0].reserved",
                "eq",
                0
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                4
            ],
            [
                "$.roomTypes[1].roomTypeName",
                "eq",
                "Deluxe"
            ],
            [
                "$.roomTypes[1].available",
                "eq",
                3
            ],
            [
                "$.roomTypes[2].roomTypeName",
                "eq",
                "Suite"
            ],
            [
                "$.roomTypes[2].available",
                "eq",
                1
            ]
        ],
        "section": "AVAILABILITY (May 2028, nothing booked yet)"
    },
    {
        "id": "AV-02",
        "title": "With prices (Room Only, 7 nights)",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-08&ratePlanId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].quote.total",
                "eq",
                9450
            ],
            [
                "$.roomTypes[1].quote.total",
                "eq",
                15750
            ],
            [
                "$.roomTypes[2].quote.total",
                "eq",
                31500
            ]
        ],
        "section": null
    },
    {
        "id": "AV-03",
        "title": "3 adults: only the Suite",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-04&adults=3",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes",
                "len",
                1
            ],
            [
                "$.roomTypes[0].roomTypeName",
                "eq",
                "Suite"
            ]
        ],
        "section": null
    },
    {
        "id": "AV-04",
        "title": "3 children: nothing fits",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-04&children=3",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes",
                "len",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "AV-05",
        "title": "Dates the wrong way round",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-05&checkOut=2028-05-01",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-06",
        "title": "Missing dates",
        "method": "GET",
        "path": "/api/availability?propertyId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-07",
        "title": "Zero adults",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-04&adults=0",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Availability.InvalidGuests",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-08",
        "title": "Property that does not exist",
        "method": "GET",
        "path": "/api/availability?propertyId=99999&checkIn=2028-05-01&checkOut=2028-05-04",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-09",
        "title": "Rate plan that does not exist",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-01&checkOut=2028-05-04&ratePlanId=99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RatePlan.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-10",
        "title": "Rate plan not valid in 2031",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2031-05-01&checkOut=2031-05-04&ratePlanId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "RatePlan.NotValidForDates",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-11",
        "title": "Free Standard rooms: 101 to 104, all ready",
        "method": "GET",
        "path": "/api/availability/rooms?propertyId=1&roomTypeId=1&checkIn=2028-05-01&checkOut=2028-05-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                4
            ],
            [
                "$[0].roomNo",
                "eq",
                "101"
            ],
            [
                "$[0].readyNow",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "AV-12",
        "title": "Free rooms: room type that does not exist",
        "method": "GET",
        "path": "/api/availability/rooms?propertyId=1&roomTypeId=99999&checkIn=2028-05-01&checkOut=2028-05-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "RoomType.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-13",
        "title": "Free rooms: property that does not exist",
        "method": "GET",
        "path": "/api/availability/rooms?propertyId=99999&roomTypeId=1&checkIn=2028-05-01&checkOut=2028-05-08",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "AV-14",
        "title": "Book 2 Standard rooms, 1 to 4 May",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-05-01\", \"checkOut\": \"2028-05-04\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 2}]}",
        "name": "avBook",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "AV-15",
        "title": "2 to 3 May: Standard reserved 2, available 2",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-02&checkOut=2028-05-03",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                2
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "AV-16",
        "title": "4 to 5 May (the stay ends that morning): nothing reserved",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-04&checkOut=2028-05-05",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                0
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "AV-17",
        "title": "Cancel the booking",
        "method": "POST",
        "path": "/api/reservations/{{avBook.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "AV-18",
        "title": "2 to 3 May again: all 4 free",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-05-02&checkOut=2028-05-03",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                0
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "RS-01",
        "title": "2 Standard (Room Only) + 1 Deluxe (Bed & Breakfast), 10 to 13 March",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-10\", \"checkOut\": \"2028-03-13\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 2}, {\"roomTypeId\": 2, \"ratePlanId\": 2, \"quantity\": 1}]}",
        "name": "createRes",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.totalAmount",
                "eq",
                17400
            ],
            [
                "$.items",
                "len",
                3
            ],
            [
                "$.status",
                "eq",
                "Confirmed"
            ],
            [
                "$.source",
                "eq",
                "Phone"
            ],
            [
                "$.nights",
                "eq",
                3
            ],
            [
                "header:location",
                "exists",
                null
            ]
        ],
        "section": "RESERVATIONS (March 2028)"
    },
    {
        "id": "RS-02",
        "title": "Read it back",
        "method": "GET",
        "path": "/api/reservations/{{createRes.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.reservationNo",
                "exists",
                null
            ],
            [
                "$.items",
                "len",
                3
            ],
            [
                "$.guestName",
                "eq",
                "Abebe Kebede"
            ]
        ],
        "section": null
    },
    {
        "id": "RS-03",
        "title": "Availability 10 to 11 March: Standard 2 reserved, Deluxe 1 reserved",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn=2028-03-10&checkOut=2028-03-11",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                2
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                2
            ],
            [
                "$.roomTypes[1].reserved",
                "eq",
                1
            ],
            [
                "$.roomTypes[1].available",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "RS-04",
        "title": "Book the last 2 Standard rooms (online)",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Online\", \"checkIn\": \"2028-03-10\", \"checkOut\": \"2028-03-13\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 2}]}",
        "name": null,
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RS-05",
        "title": "One more Standard room",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-10\", \"checkOut\": \"2028-03-13\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 409,
        "code": "Reservation.NoAvailability",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-06",
        "title": "Back to back: a Standard room from 13 March",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-13\", \"checkOut\": \"2028-03-15\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RS-07",
        "title": "The only Suite, 10 to 13 March",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-10\", \"checkOut\": \"2028-03-13\", \"items\": [{\"roomTypeId\": 3, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "suite1",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.totalAmount",
                "eq",
                15000
            ]
        ],
        "section": null
    },
    {
        "id": "RS-08",
        "title": "The Suite again",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-11\", \"checkOut\": \"2028-03-12\", \"items\": [{\"roomTypeId\": 3, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 409,
        "code": "Reservation.NoAvailability",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-09",
        "title": "Cancel the first Suite booking",
        "method": "POST",
        "path": "/api/reservations/{{suite1.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "RS-10",
        "title": "Cancel it again",
        "method": "POST",
        "path": "/api/reservations/{{suite1.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "Reservation.CannotCancel",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-11",
        "title": "The Suite is free again",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-11\", \"checkOut\": \"2028-03-12\", \"items\": [{\"roomTypeId\": 3, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RS-12",
        "title": "A 7-night Suite stay gets the long-stay discount",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-03-20\", \"checkOut\": \"2028-03-27\", \"items\": [{\"roomTypeId\": 3, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.items[0].nightlyRate",
                "eq",
                4500
            ],
            [
                "$.totalAmount",
                "eq",
                31500
            ]
        ],
        "section": null
    },
    {
        "id": "RS-13",
        "title": "Walk-in with a future date",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"WalkIn\", \"checkIn\": \"2028-03-10\", \"checkOut\": \"2028-03-12\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Reservation.WalkInMustBeToday",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-14",
        "title": "Check-in in the past",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2020-01-01\", \"checkOut\": \"2020-01-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Reservation.CheckInInPast",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-15",
        "title": "Unknown source",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Pigeon\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Reservation.InvalidSource",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-16",
        "title": "No items",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": []}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-17",
        "title": "Quantity 0",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 0}]}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-18",
        "title": "Check-out before check-in",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-05\", \"checkOut\": \"2028-04-01\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Stay.InvalidDates",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-19",
        "title": "Rate plan not valid for the dates",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2031-04-01\", \"checkOut\": \"2031-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "RatePlan.NotValidForDates",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-20",
        "title": "Guest that does not exist",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": 999999, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 404,
        "code": "Guest.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-21",
        "title": "Room type that does not exist",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 99999, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Reservation.UnknownRoomType",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-22",
        "title": "Rate plan that does not exist",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 99999, \"quantity\": 1}]}",
        "name": null,
        "status": 400,
        "code": "Reservation.UnknownRatePlan",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-23",
        "title": "Property that does not exist",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 99999, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-04-01\", \"checkOut\": \"2028-04-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-24",
        "title": "List the hotel: 7 reservations so far",
        "method": "GET",
        "path": "/api/reservations?propertyId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                7
            ]
        ],
        "section": null
    },
    {
        "id": "RS-25",
        "title": "Only cancelled ones (the May booking and the first Suite)",
        "method": "GET",
        "path": "/api/reservations?status=cancelled",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "RS-26",
        "title": "Unknown status",
        "method": "GET",
        "path": "/api/reservations?status=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Reservation.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-27",
        "title": "Search by number",
        "method": "GET",
        "path": "/api/reservations?q=RES-",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                7
            ]
        ],
        "section": null
    },
    {
        "id": "RS-28",
        "title": "Search by guest name",
        "method": "GET",
        "path": "/api/reservations?q=kebede",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                7
            ]
        ],
        "section": null
    },
    {
        "id": "RS-29",
        "title": "Arriving in March 2028",
        "method": "GET",
        "path": "/api/reservations?arrivingFrom=2028-03-01&arrivingTo=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                6
            ]
        ],
        "section": null
    },
    {
        "id": "RS-30",
        "title": "Paging: 2 per page",
        "method": "GET",
        "path": "/api/reservations?page=1&pageSize=2",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items",
                "len",
                2
            ],
            [
                "$.total",
                "eq",
                7
            ]
        ],
        "section": null
    },
    {
        "id": "RS-31",
        "title": "Filter by guest",
        "method": "GET",
        "path": "/api/reservations?guestId={{guestA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                7
            ]
        ],
        "section": null
    },
    {
        "id": "RS-32",
        "title": "Reservation that does not exist",
        "method": "GET",
        "path": "/api/reservations/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Reservation.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-33",
        "title": "No token",
        "method": "GET",
        "path": "/api/reservations",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-34",
        "title": "Delete a rate plan that bookings use",
        "method": "DELETE",
        "path": "/api/rate-plans/1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "RatePlan.InUse",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-35",
        "title": "Delete a guest who has reservations",
        "method": "DELETE",
        "path": "/api/guests/{{guestA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "Guest.HasReservations",
        "checks": [],
        "section": null
    },
    {
        "id": "RS-36",
        "title": "Front desk books a Standard room (allowed)",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "f",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-07-01\", \"checkOut\": \"2028-07-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "fdBook",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "RS-37",
        "title": "Front desk cancels it (allowed)",
        "method": "POST",
        "path": "/api/reservations/{{fdBook.response.body.$.id}}/cancel",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "RE-01",
        "title": "March 2028: 248 room-nights on sale, 25 sold, revenue 65900",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.days",
                "eq",
                31
            ],
            [
                "$.rooms",
                "eq",
                8
            ],
            [
                "$.daily",
                "len",
                31
            ],
            [
                "$.byRoomType",
                "len",
                3
            ],
            [
                "$.summary.availableRoomNights",
                "eq",
                248
            ],
            [
                "$.summary.occupiedRoomNights",
                "eq",
                25
            ],
            [
                "$.summary.occupancyPercent",
                "eq",
                10.08
            ],
            [
                "$.summary.roomRevenue",
                "eq",
                65900
            ],
            [
                "$.summary.adr",
                "eq",
                2636
            ],
            [
                "$.summary.revPar",
                "eq",
                265.73
            ]
        ],
        "section": "REPORTS: performance (March 2028, built from the bookings made above)"
    },
    {
        "id": "RE-02",
        "title": "By room type: Standard",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.byRoomType[0].roomTypeName",
                "eq",
                "Standard"
            ],
            [
                "$.byRoomType[0].rooms",
                "eq",
                4
            ],
            [
                "$.byRoomType[0].figures.availableRoomNights",
                "eq",
                124
            ],
            [
                "$.byRoomType[0].figures.occupiedRoomNights",
                "eq",
                14
            ],
            [
                "$.byRoomType[0].figures.occupancyPercent",
                "eq",
                11.29
            ],
            [
                "$.byRoomType[0].figures.roomRevenue",
                "eq",
                21000
            ],
            [
                "$.byRoomType[0].figures.adr",
                "eq",
                1500
            ],
            [
                "$.byRoomType[0].figures.revPar",
                "eq",
                169.35
            ]
        ],
        "section": null
    },
    {
        "id": "RE-03",
        "title": "By room type: Deluxe",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.byRoomType[1].roomTypeName",
                "eq",
                "Deluxe"
            ],
            [
                "$.byRoomType[1].figures.occupiedRoomNights",
                "eq",
                3
            ],
            [
                "$.byRoomType[1].figures.occupancyPercent",
                "eq",
                3.23
            ],
            [
                "$.byRoomType[1].figures.roomRevenue",
                "eq",
                8400
            ],
            [
                "$.byRoomType[1].figures.adr",
                "eq",
                2800
            ],
            [
                "$.byRoomType[1].figures.revPar",
                "eq",
                90.32
            ]
        ],
        "section": null
    },
    {
        "id": "RE-04",
        "title": "By room type: Suite (the cancelled booking is not counted)",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.byRoomType[2].roomTypeName",
                "eq",
                "Suite"
            ],
            [
                "$.byRoomType[2].figures.occupiedRoomNights",
                "eq",
                8
            ],
            [
                "$.byRoomType[2].figures.occupancyPercent",
                "eq",
                25.81
            ],
            [
                "$.byRoomType[2].figures.roomRevenue",
                "eq",
                36500
            ],
            [
                "$.byRoomType[2].figures.adr",
                "eq",
                4562.5
            ],
            [
                "$.byRoomType[2].figures.revPar",
                "eq",
                1177.42
            ]
        ],
        "section": null
    },
    {
        "id": "RE-05",
        "title": "Day by day: 10 March (5 rooms sold)",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.daily[9].date",
                "eq",
                "2028-03-10"
            ],
            [
                "$.daily[9].availableRooms",
                "eq",
                8
            ],
            [
                "$.daily[9].occupiedRooms",
                "eq",
                5
            ],
            [
                "$.daily[9].occupancyPercent",
                "eq",
                62.5
            ],
            [
                "$.daily[9].roomRevenue",
                "eq",
                8800
            ],
            [
                "$.daily[9].adr",
                "eq",
                1760
            ],
            [
                "$.daily[9].revPar",
                "eq",
                1100
            ]
        ],
        "section": null
    },
    {
        "id": "RE-06",
        "title": "Day by day: 11 March (the Suite joins: 6 rooms sold)",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.daily[10].occupiedRooms",
                "eq",
                6
            ],
            [
                "$.daily[10].occupancyPercent",
                "eq",
                75
            ],
            [
                "$.daily[10].roomRevenue",
                "eq",
                13800
            ],
            [
                "$.daily[10].adr",
                "eq",
                2300
            ],
            [
                "$.daily[10].revPar",
                "eq",
                1725
            ]
        ],
        "section": null
    },
    {
        "id": "RE-07",
        "title": "Day by day: 13 March (1 room), 15 March (empty)",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.daily[12].occupiedRooms",
                "eq",
                1
            ],
            [
                "$.daily[12].roomRevenue",
                "eq",
                1500
            ],
            [
                "$.daily[12].occupancyPercent",
                "eq",
                12.5
            ],
            [
                "$.daily[12].revPar",
                "eq",
                187.5
            ],
            [
                "$.daily[14].occupiedRooms",
                "eq",
                0
            ],
            [
                "$.daily[14].roomRevenue",
                "eq",
                0
            ],
            [
                "$.daily[14].adr",
                "eq",
                0
            ],
            [
                "$.daily[14].revPar",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "RE-08",
        "title": "A period with no bookings: everything is zero",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2029-01-01&to=2029-01-10",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.days",
                "eq",
                10
            ],
            [
                "$.summary.availableRoomNights",
                "eq",
                80
            ],
            [
                "$.summary.occupiedRoomNights",
                "eq",
                0
            ],
            [
                "$.summary.occupancyPercent",
                "eq",
                0
            ],
            [
                "$.summary.roomRevenue",
                "eq",
                0
            ],
            [
                "$.summary.adr",
                "eq",
                0
            ],
            [
                "$.summary.revPar",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "RE-09",
        "title": "One single day",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-10&to=2028-03-10",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.days",
                "eq",
                1
            ],
            [
                "$.daily",
                "len",
                1
            ],
            [
                "$.summary.occupiedRoomNights",
                "eq",
                5
            ],
            [
                "$.summary.roomRevenue",
                "eq",
                8800
            ]
        ],
        "section": null
    },
    {
        "id": "RE-10",
        "title": "A period that cuts a booking: only the nights inside count (Suite 25 and 26 March)",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-25&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.summary.availableRoomNights",
                "eq",
                56
            ],
            [
                "$.summary.occupiedRoomNights",
                "eq",
                2
            ],
            [
                "$.summary.occupancyPercent",
                "eq",
                3.57
            ],
            [
                "$.summary.roomRevenue",
                "eq",
                9000
            ],
            [
                "$.summary.adr",
                "eq",
                4500
            ],
            [
                "$.summary.revPar",
                "eq",
                160.71
            ]
        ],
        "section": null
    },
    {
        "id": "RE-11",
        "title": "No dates",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Report.DatesRequired",
        "checks": [],
        "section": null
    },
    {
        "id": "RE-12",
        "title": "End before start",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-31&to=2028-03-01",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Report.InvalidRange",
        "checks": [],
        "section": null
    },
    {
        "id": "RE-13",
        "title": "More than 366 days",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-01-01&to=2029-03-01",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Report.RangeTooLong",
        "checks": [],
        "section": null
    },
    {
        "id": "RE-14",
        "title": "Property that does not exist",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=99999&from=2028-03-01&to=2028-03-31",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "RE-15",
        "title": "Front desk may not see revenue",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "RE-16",
        "title": "No token",
        "method": "GET",
        "path": "/api/reports/performance?propertyId=1&from=2028-03-01&to=2028-03-31",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-01",
        "title": "Book 2 Standard rooms arriving today, 2 nights",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{dayAfter}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 2}]}",
        "name": "bookA",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.totalAmount",
                "eq",
                6000
            ]
        ],
        "section": "CHECK-IN (uses today's date; the runner works it out, in the .http file set the 3 variables at the top)"
    },
    {
        "id": "CI-02",
        "title": "Check them in: rooms 101 and 102, folio balance 3000 each",
        "method": "POST",
        "path": "/api/reservations/{{bookA.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": "checkinA",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "CheckedIn"
            ],
            [
                "$.stays",
                "len",
                2
            ],
            [
                "$.stays[0].roomNo",
                "eq",
                "101"
            ],
            [
                "$.stays[1].roomNo",
                "eq",
                "102"
            ],
            [
                "$.stays[0].balance",
                "eq",
                3000
            ]
        ],
        "section": null
    },
    {
        "id": "CI-03",
        "title": "Rooms by status: 6 clean, 2 occupied",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Clean",
                "eq",
                6
            ],
            [
                "$.Occupied",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "CI-04",
        "title": "The occupied rooms",
        "method": "GET",
        "path": "/api/rooms?status=Occupied",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "CI-05",
        "title": "Who is in the hotel",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                2
            ],
            [
                "$.items[0].balance",
                "eq",
                3000
            ]
        ],
        "section": null
    },
    {
        "id": "CI-06",
        "title": "One stay in detail",
        "method": "GET",
        "path": "/api/stays/{{checkinA.response.body.$.stays[0].id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.idNumberMasked",
                "eq",
                "********6655"
            ],
            [
                "$.idVerifiedBy",
                "eq",
                "Hotel Manager"
            ],
            [
                "$.payAtCheckout",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "CI-07",
        "title": "The reservation is CheckedIn and shows its rooms",
        "method": "GET",
        "path": "/api/reservations/{{bookA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "CheckedIn"
            ],
            [
                "$.items[0].roomNo",
                "eq",
                "101"
            ]
        ],
        "section": null
    },
    {
        "id": "CI-08",
        "title": "Check in the same reservation again",
        "method": "POST",
        "path": "/api/reservations/{{bookA.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 409,
        "code": "Reservation.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-09",
        "title": "Availability today to tomorrow: Standard 2 reserved, 2 free",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn={{today}}&checkOut={{tomorrow}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                2
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "CI-10",
        "title": "A walk-in guest books for tonight",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"WalkIn\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "walkin",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.source",
                "eq",
                "WalkIn"
            ]
        ],
        "section": null
    },
    {
        "id": "CI-11",
        "title": "Check in with a passport: room 103, balance 1500",
        "method": "POST",
        "path": "/api/reservations/{{walkin.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"Passport\", \"idNumber\": \"EP7654321\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2031-08-01\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stays[0].roomNo",
                "eq",
                "103"
            ],
            [
                "$.stays[0].balance",
                "eq",
                1500
            ]
        ],
        "section": null
    },
    {
        "id": "CI-12",
        "title": "Book a Deluxe room for tonight",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 2, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "bookB",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.totalAmount",
                "eq",
                2500
            ]
        ],
        "section": null
    },
    {
        "id": "CI-13",
        "title": "Front desk checks them in and chooses room 203 (id 7)",
        "method": "POST",
        "path": "/api/reservations/{{bookB.response.body.$.id}}/check-in",
        "auth": "f",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\", \"rooms\": [{\"itemId\": {{bookB.response.body.$.items[0].id}}, \"roomId\": 7}]}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stays[0].roomNo",
                "eq",
                "203"
            ]
        ],
        "section": null
    },
    {
        "id": "CI-14",
        "title": "Add a second guest",
        "method": "POST",
        "path": "/api/guests",
        "auth": "m",
        "body": "{\"fullName\": \"Tigist Haile\", \"phone\": \"+251922000444\"}",
        "name": "guest2",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-15",
        "title": "Book a Standard room for the second guest",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guest2.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "bookC",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-16",
        "title": "Unknown ID type",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"Library card\", \"idNumber\": \"L-001\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 400,
        "code": "CheckIn.InvalidIdType",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-17",
        "title": "Expired ID",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2020-01-01\"}",
        "name": null,
        "status": 400,
        "code": "CheckIn.IdExpired",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-18",
        "title": "An ID that belongs to the first guest",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 409,
        "code": "IdDocument.BelongsToOtherGuest",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-19",
        "title": "Choose an occupied room (101)",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\", \"rooms\": [{\"itemId\": {{bookC.response.body.$.items[0].id}}, \"roomId\": 1}]}",
        "name": null,
        "status": 409,
        "code": "Room.NotClean",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-20",
        "title": "Choose the Suite room for a Standard booking",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\", \"rooms\": [{\"itemId\": {{bookC.response.body.$.items[0].id}}, \"roomId\": 8}]}",
        "name": null,
        "status": 400,
        "code": "CheckIn.InvalidRoom",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-21",
        "title": "An item that is not in this reservation",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\", \"rooms\": [{\"itemId\": 999999, \"roomId\": 4}]}",
        "name": null,
        "status": 400,
        "code": "CheckIn.ItemNotInReservation",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-22",
        "title": "The same item listed twice",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\", \"rooms\": [{\"itemId\": {{bookC.response.body.$.items[0].id}}, \"roomId\": 4}, {\"itemId\": {{bookC.response.body.$.items[0].id}}, \"roomId\": 3}]}",
        "name": null,
        "status": 400,
        "code": "CheckIn.DuplicateRoomChoice",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-23",
        "title": "Mark room 104 (id 4), the last free Standard room, Dirty",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "m",
        "body": "{\"status\": \"Dirty\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-24",
        "title": "No clean room",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\"}",
        "name": null,
        "status": 409,
        "code": "CheckIn.NoCleanRoom",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-25",
        "title": "Housekeeping finishes: room 104 is Clean",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "m",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-26",
        "title": "Check in again: room 104, balance 1500",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET1122334455\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2033-01-01\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stays[0].roomNo",
                "eq",
                "104"
            ],
            [
                "$.stays[0].balance",
                "eq",
                1500
            ]
        ],
        "section": null
    },
    {
        "id": "CI-27",
        "title": "A booking for 2028 (Suite)",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2028-06-10\", \"checkOut\": \"2028-06-12\", \"items\": [{\"roomTypeId\": 3, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "future",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-28",
        "title": "Check in too early",
        "method": "POST",
        "path": "/api/reservations/{{future.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 409,
        "code": "CheckIn.TooEarly",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-29",
        "title": "Cancel it",
        "method": "POST",
        "path": "/api/reservations/{{future.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CI-30",
        "title": "Check in a cancelled reservation",
        "method": "POST",
        "path": "/api/reservations/{{future.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 409,
        "code": "Reservation.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-31",
        "title": "Reservation that does not exist",
        "method": "POST",
        "path": "/api/reservations/99999/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 404,
        "code": "Reservation.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-32",
        "title": "No token",
        "method": "POST",
        "path": "/api/reservations/1/check-in",
        "auth": null,
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\"}",
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-33",
        "title": "Empty body",
        "method": "POST",
        "path": "/api/reservations/{{bookC.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "CI-34",
        "title": "Final picture: 5 guests in the hotel",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "CI-35",
        "title": "Rooms by status: 5 occupied, 3 clean",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Occupied",
                "eq",
                5
            ],
            [
                "$.Clean",
                "eq",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "ST-01",
        "title": "Unknown status",
        "method": "GET",
        "path": "/api/stays?status=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Stay.InvalidStatus",
        "checks": [],
        "section": "STAYS"
    },
    {
        "id": "ST-02",
        "title": "Search by guest name",
        "method": "GET",
        "path": "/api/stays?q=Tigist",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].roomNo",
                "eq",
                "104"
            ]
        ],
        "section": null
    },
    {
        "id": "ST-03",
        "title": "Paging: 2 per page",
        "method": "GET",
        "path": "/api/stays?page=1&pageSize=2",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items",
                "len",
                2
            ],
            [
                "$.total",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "ST-04",
        "title": "Stay that does not exist",
        "method": "GET",
        "path": "/api/stays/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Stay.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "ST-05",
        "title": "No token",
        "method": "GET",
        "path": "/api/stays",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "DS-01",
        "title": "Today: 4 bookings arrived, 5 rooms in house, nobody leaving",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1&date={{today}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.inHouseRooms",
                "eq",
                5
            ],
            [
                "$.arrivals",
                "len",
                4
            ],
            [
                "$.departures",
                "len",
                0
            ],
            [
                "$.arrivals[0].roomTypes",
                "eq",
                "2 x Standard"
            ],
            [
                "$.arrivals[0].rooms",
                "eq",
                2
            ],
            [
                "$.arrivals[0].nights",
                "eq",
                2
            ],
            [
                "$.arrivals[0].status",
                "eq",
                "CheckedIn"
            ],
            [
                "$.arrivals[3].guestName",
                "eq",
                "Tigist Haile"
            ]
        ],
        "section": "DAY SHEET (arrivals, departures, in house): the 5 guests checked in above"
    },
    {
        "id": "DS-02",
        "title": "Tomorrow: rooms 103, 104 and 203 leave",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1&date={{tomorrow}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.arrivals",
                "len",
                0
            ],
            [
                "$.departures",
                "len",
                3
            ],
            [
                "$.departures[0].roomNo",
                "eq",
                "103"
            ],
            [
                "$.departures[0].balance",
                "eq",
                1500
            ],
            [
                "$.departures[1].roomNo",
                "eq",
                "104"
            ],
            [
                "$.departures[2].roomNo",
                "eq",
                "203"
            ],
            [
                "$.departures[2].balance",
                "eq",
                2500
            ]
        ],
        "section": null
    },
    {
        "id": "DS-03",
        "title": "The day after: rooms 101 and 102 leave",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1&date={{dayAfter}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.departures",
                "len",
                2
            ],
            [
                "$.departures[0].roomNo",
                "eq",
                "101"
            ],
            [
                "$.departures[0].balance",
                "eq",
                3000
            ],
            [
                "$.departures[1].roomNo",
                "eq",
                "102"
            ]
        ],
        "section": null
    },
    {
        "id": "DS-04",
        "title": "No date given: it means today",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.arrivals",
                "len",
                4
            ],
            [
                "$.inHouseRooms",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "DS-05",
        "title": "Front desk may read the day sheet",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1&date={{today}}",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.inHouseRooms",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "DS-06",
        "title": "Property that does not exist",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Property.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "DS-07",
        "title": "No token",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1&date={{today}}",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-01",
        "title": "Find the stay in room 101",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=101",
        "auth": "m",
        "body": null,
        "name": "find101",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": "FOLIOS AND BILLING (the stay in room 101, balance 3000)"
    },
    {
        "id": "FO-02",
        "title": "Its folio: one RoomCharge of 3000, nothing paid, still open",
        "method": "GET",
        "path": "/api/stays/{{find101.response.body.$.items[0].id}}/folio",
        "auth": "m",
        "body": null,
        "name": "folio101",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Open"
            ],
            [
                "$.lines",
                "len",
                1
            ],
            [
                "$.lines[0].type",
                "eq",
                "RoomCharge"
            ],
            [
                "$.lines[0].amount",
                "eq",
                3000
            ],
            [
                "$.totalCharges",
                "eq",
                3000
            ],
            [
                "$.totalPayments",
                "eq",
                0
            ],
            [
                "$.balance",
                "eq",
                3000
            ],
            [
                "$.isPaidInFull",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "FO-03",
        "title": "Laundry 250: balance 3250",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"Laundry service\", \"amount\": 250}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.balance",
                "eq",
                3250
            ],
            [
                "$.lines[1].type",
                "eq",
                "ServiceCharge"
            ],
            [
                "$.lines[1].postedBy",
                "eq",
                "Hotel Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "FO-04",
        "title": "VAT on the laundry (type Tax): balance 3287.50",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"VAT on laundry\", \"amount\": 37.5, \"type\": \"Tax\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.balance",
                "eq",
                3287.5
            ]
        ],
        "section": null
    },
    {
        "id": "FO-05",
        "title": "A deposit of 1000 in cash: balance 2287.50",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 1000, \"method\": \"Cash\", \"note\": \"Deposit at the front desk\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.balance",
                "eq",
                2287.5
            ],
            [
                "$.totalPayments",
                "eq",
                1000
            ],
            [
                "$.lines[3].type",
                "eq",
                "Payment"
            ],
            [
                "$.lines[3].paymentMethod",
                "eq",
                "Cash"
            ]
        ],
        "section": null
    },
    {
        "id": "FO-06",
        "title": "More than the amount due",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 3000, \"method\": \"Cash\"}",
        "name": null,
        "status": 409,
        "code": "Folio.Overpayment",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-07",
        "title": "Payment of zero",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 0, \"method\": \"Cash\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-08",
        "title": "Negative payment",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": -50, \"method\": \"Cash\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-09",
        "title": "Unknown payment method",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 50, \"method\": \"Seashells\"}",
        "name": null,
        "status": 400,
        "code": "Folio.InvalidPaymentMethod",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-10",
        "title": "Three decimal places",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 10.123, \"method\": \"Cash\"}",
        "name": null,
        "status": 400,
        "code": "Folio.TooManyDecimals",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-11",
        "title": "Charge with no description",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"\", \"amount\": 100}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-12",
        "title": "Charge of zero",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"Minibar\", \"amount\": 0}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-13",
        "title": "Charge with type Payment",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"Sneaky\", \"amount\": 100, \"type\": \"Payment\"}",
        "name": null,
        "status": 400,
        "code": "Folio.InvalidChargeType",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-14",
        "title": "Front desk may not adjust",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/adjustments",
        "auth": "f",
        "body": "{\"reason\": \"Friendly discount\", \"amount\": -100}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-15",
        "title": "Manager gives a discount of 287.50: balance 2000",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/adjustments",
        "auth": "m",
        "body": "{\"reason\": \"Goodwill discount for late check-in\", \"amount\": -287.5}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.balance",
                "eq",
                2000
            ],
            [
                "$.lines[4].type",
                "eq",
                "Adjustment"
            ],
            [
                "$.lines[4].amount",
                "eq",
                -287.5
            ]
        ],
        "section": null
    },
    {
        "id": "FO-16",
        "title": "An adjustment that would make the balance negative",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/adjustments",
        "auth": "m",
        "body": "{\"reason\": \"Too generous\", \"amount\": -5000}",
        "name": null,
        "status": 409,
        "code": "Folio.NegativeBalance",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-17",
        "title": "Adjustment of zero",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/adjustments",
        "auth": "m",
        "body": "{\"reason\": \"Nothing\", \"amount\": 0}",
        "name": null,
        "status": 400,
        "code": "Folio.ZeroAdjustment",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-18",
        "title": "Adjustment with no reason",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/adjustments",
        "auth": "m",
        "body": "{\"reason\": \"\", \"amount\": -10}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-19",
        "title": "Front desk takes the rest, 2000 by mobile money: balance 0",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "f",
        "body": "{\"amount\": 2000, \"method\": \"MobileMoney\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.balance",
                "eq",
                0
            ],
            [
                "$.isPaidInFull",
                "eq",
                true
            ],
            [
                "$.status",
                "eq",
                "Open"
            ]
        ],
        "section": null
    },
    {
        "id": "FO-20",
        "title": "Paying again",
        "method": "POST",
        "path": "/api/folios/{{folio101.response.body.$.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 1, \"method\": \"Cash\"}",
        "name": null,
        "status": 409,
        "code": "Folio.Overpayment",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-21",
        "title": "The full bill: 6 lines",
        "method": "GET",
        "path": "/api/folios/{{folio101.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.lines",
                "len",
                6
            ],
            [
                "$.totalCharges",
                "eq",
                3000
            ],
            [
                "$.totalPayments",
                "eq",
                3000
            ]
        ],
        "section": null
    },
    {
        "id": "FO-22",
        "title": "Room 101 is paid, room 102 still owes 3000",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=102",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].balance",
                "eq",
                3000
            ]
        ],
        "section": null
    },
    {
        "id": "FO-23",
        "title": "Folio that does not exist (read)",
        "method": "GET",
        "path": "/api/folios/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Folio.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-24",
        "title": "Folio that does not exist (payment)",
        "method": "POST",
        "path": "/api/folios/99999/payments",
        "auth": "m",
        "body": "{\"amount\": 10, \"method\": \"Cash\"}",
        "name": null,
        "status": 404,
        "code": "Folio.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-25",
        "title": "Stay that has no folio",
        "method": "GET",
        "path": "/api/stays/99999/folio",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Folio.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "FO-26",
        "title": "No token",
        "method": "GET",
        "path": "/api/folios/{{folio101.response.body.$.id}}",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-01",
        "title": "Find the stay in room 102 (balance 3000)",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=102",
        "auth": "m",
        "body": null,
        "name": "find102",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": "CHECK-OUT AND PAYMENT (part 10)"
    },
    {
        "id": "CO-02",
        "title": "Final bill for room 102: 3000 due, check-out possible",
        "method": "GET",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/final-bill",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stayStatus",
                "eq",
                "CheckedIn"
            ],
            [
                "$.amountDue",
                "eq",
                3000
            ],
            [
                "$.canCheckOut",
                "eq",
                true
            ],
            [
                "$.bill.balance",
                "eq",
                3000
            ],
            [
                "$.bill.lines",
                "len",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "CO-03",
        "title": "Check out with no payment while 3000 is due",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 409,
        "code": "CheckOut.BalanceDue",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-04",
        "title": "A partial payment of 1000 is not enough (nothing is saved)",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 1000, \"method\": \"Cash\"}",
        "name": null,
        "status": 409,
        "code": "CheckOut.BalanceDue",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-05",
        "title": "More than the amount due",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 3500, \"method\": \"Cash\"}",
        "name": null,
        "status": 409,
        "code": "Folio.Overpayment",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-06",
        "title": "An amount but no payment method",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 3000}",
        "name": null,
        "status": 400,
        "code": "CheckOut.PaymentMethodRequired",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-07",
        "title": "Unknown payment method",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 3000, \"method\": \"Seashells\"}",
        "name": null,
        "status": 400,
        "code": "Folio.InvalidPaymentMethod",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-08",
        "title": "Three decimal places",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 2999.999, \"method\": \"Cash\"}",
        "name": null,
        "status": 400,
        "code": "Folio.TooManyDecimals",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-09",
        "title": "Amount of zero",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 0, \"method\": \"Cash\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-10",
        "title": "After all those refusals nothing has changed: still 3000 due, still checked in",
        "method": "GET",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/final-bill",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stayStatus",
                "eq",
                "CheckedIn"
            ],
            [
                "$.amountDue",
                "eq",
                3000
            ],
            [
                "$.bill.lines",
                "len",
                1
            ],
            [
                "$.bill.status",
                "eq",
                "Open"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-11",
        "title": "Front desk checks room 102 out and takes 3000 by card",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "f",
        "body": "{\"amount\": 3000, \"method\": \"Card\", \"note\": \"Settled at the front desk\"}",
        "name": "out102",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "102"
            ],
            [
                "$.checkedOutAt",
                "exists",
                null
            ],
            [
                "$.reservationStatus",
                "eq",
                "CheckedIn"
            ],
            [
                "$.receipt.status",
                "eq",
                "Closed"
            ],
            [
                "$.receipt.balance",
                "eq",
                0
            ],
            [
                "$.receipt.isPaidInFull",
                "eq",
                true
            ],
            [
                "$.receipt.lines",
                "len",
                2
            ],
            [
                "$.receipt.lines[1].type",
                "eq",
                "Payment"
            ],
            [
                "$.receipt.lines[1].paymentMethod",
                "eq",
                "Card"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-12",
        "title": "Room 102 is now Dirty, waiting for housekeeping",
        "method": "GET",
        "path": "/api/rooms/2",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "102"
            ],
            [
                "$.status",
                "eq",
                "Dirty"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-13",
        "title": "The stay is CheckedOut and has a check-out time",
        "method": "GET",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "CheckedOut"
            ],
            [
                "$.actualCheckOut",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "CO-14",
        "title": "Check out the same stay again",
        "method": "POST",
        "path": "/api/stays/{{find102.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 409,
        "code": "CheckOut.NotCheckedIn",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-15",
        "title": "A closed folio takes no payment",
        "method": "POST",
        "path": "/api/folios/{{out102.response.body.$.receipt.id}}/payments",
        "auth": "m",
        "body": "{\"amount\": 1, \"method\": \"Cash\"}",
        "name": null,
        "status": 409,
        "code": "Folio.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-16",
        "title": "A closed folio takes no charge",
        "method": "POST",
        "path": "/api/folios/{{out102.response.body.$.receipt.id}}/charges",
        "auth": "m",
        "body": "{\"description\": \"Late minibar\", \"amount\": 50}",
        "name": null,
        "status": 409,
        "code": "Folio.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-17",
        "title": "The booking is still CheckedIn, because room 101 of the same booking is still occupied",
        "method": "GET",
        "path": "/api/reservations/{{bookA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "CheckedIn"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-18",
        "title": "Room 101 is already paid in full: check out with an empty body",
        "method": "POST",
        "path": "/api/stays/{{find101.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{}",
        "name": "out101",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "101"
            ],
            [
                "$.reservationStatus",
                "eq",
                "CheckedOut"
            ],
            [
                "$.receipt.status",
                "eq",
                "Closed"
            ],
            [
                "$.receipt.lines",
                "len",
                6
            ],
            [
                "$.receipt.balance",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "CO-19",
        "title": "Now the whole booking is CheckedOut",
        "method": "GET",
        "path": "/api/reservations/{{bookA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "CheckedOut"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-20",
        "title": "The final bill of a checked-out stay: nothing due, no check-out possible",
        "method": "GET",
        "path": "/api/stays/{{find101.response.body.$.items[0].id}}/final-bill",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stayStatus",
                "eq",
                "CheckedOut"
            ],
            [
                "$.amountDue",
                "eq",
                0
            ],
            [
                "$.canCheckOut",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "CO-21",
        "title": "Rooms by status: 3 occupied, 2 dirty, 3 clean",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Occupied",
                "eq",
                3
            ],
            [
                "$.Dirty",
                "eq",
                2
            ],
            [
                "$.Clean",
                "eq",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "CO-22",
        "title": "Housekeeping cleans room 101",
        "method": "PATCH",
        "path": "/api/rooms/1/status",
        "auth": "f",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-23",
        "title": "Housekeeping cleans room 102",
        "method": "PATCH",
        "path": "/api/rooms/2/status",
        "auth": "f",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-24",
        "title": "Find the stay in room 103 (balance 1500)",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=103",
        "auth": "m",
        "body": null,
        "name": "find103",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "CO-25",
        "title": "Check out with no body at all while 1500 is due",
        "method": "POST",
        "path": "/api/stays/{{find103.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "CheckOut.BalanceDue",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-26",
        "title": "Room 103 pays exactly 1500 by bank transfer",
        "method": "POST",
        "path": "/api/stays/{{find103.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 1500, \"method\": \"BankTransfer\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "103"
            ],
            [
                "$.reservationStatus",
                "eq",
                "CheckedOut"
            ],
            [
                "$.receipt.lines",
                "len",
                2
            ],
            [
                "$.receipt.balance",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "CO-27",
        "title": "Find the stay in room 104 (balance 1500)",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=104",
        "auth": "m",
        "body": null,
        "name": "find104",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "CO-28",
        "title": "Room 104 pays 1500 in cash",
        "method": "POST",
        "path": "/api/stays/{{find104.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 1500, \"method\": \"Cash\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "104"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-29",
        "title": "Find the stay in room 203 (balance 2500)",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=203",
        "auth": "m",
        "body": null,
        "name": "find203",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "CO-30",
        "title": "Room 203 pays 2500 by mobile money",
        "method": "POST",
        "path": "/api/stays/{{find203.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 2500, \"method\": \"MobileMoney\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomNo",
                "eq",
                "203"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-31",
        "title": "Nobody is checked in any more",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "CO-32",
        "title": "Five stays are checked out",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedOut",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "CO-33",
        "title": "Rooms by status: 0 occupied, 3 dirty (103, 104, 203), 5 clean",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Occupied",
                "eq",
                0
            ],
            [
                "$.Dirty",
                "eq",
                3
            ],
            [
                "$.Clean",
                "eq",
                5
            ]
        ],
        "section": null
    },
    {
        "id": "CO-34",
        "title": "Availability for tonight: every Standard room is free again",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn={{today}}&checkOut={{tomorrow}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.roomTypes[0].reserved",
                "eq",
                0
            ],
            [
                "$.roomTypes[0].available",
                "eq",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "CO-35",
        "title": "A new guest books a Standard room for tonight",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "bookD",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "CO-36",
        "title": "Check in: the cleaned room 101 is used, the dirty ones are skipped",
        "method": "POST",
        "path": "/api/reservations/{{bookD.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stays[0].roomNo",
                "eq",
                "101"
            ]
        ],
        "section": null
    },
    {
        "id": "CO-37",
        "title": "Check-out of a stay that does not exist",
        "method": "POST",
        "path": "/api/stays/99999/check-out",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 404,
        "code": "Stay.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-38",
        "title": "Final bill of a stay that does not exist",
        "method": "GET",
        "path": "/api/stays/99999/final-bill",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Stay.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "CO-39",
        "title": "Check-out without a token",
        "method": "POST",
        "path": "/api/stays/1/check-out",
        "auth": null,
        "body": "{}",
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-01",
        "title": "Find the guest now in room 101",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=101",
        "auth": "m",
        "body": null,
        "name": "stay101b",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": "GUEST REQUESTS (part 11): uses the guest the check-out tests left in room 101"
    },
    {
        "id": "GR-02",
        "title": "Laundry request priced at 250, high priority",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Laundry\", \"description\": \"Two shirts and a suit\", \"priority\": \"High\", \"charge\": 250}",
        "name": "gr1",
        "status": 201,
        "code": null,
        "checks": [
            [
                "header:location",
                "exists",
                null
            ],
            [
                "$.status",
                "eq",
                "Open"
            ],
            [
                "$.requestType",
                "eq",
                "Laundry"
            ],
            [
                "$.priority",
                "eq",
                "High"
            ],
            [
                "$.roomNo",
                "eq",
                "101"
            ],
            [
                "$.guestName",
                "eq",
                "Abebe Kebede"
            ],
            [
                "$.charge",
                "eq",
                250
            ],
            [
                "$.chargePosted",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "GR-03",
        "title": "Housekeeping request: priority defaults to Normal",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Housekeeping\", \"description\": \"Extra towels and pillows\"}",
        "name": "gr2",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.priority",
                "eq",
                "Normal"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-04",
        "title": "Urgent maintenance request, no price",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Maintenance\", \"description\": \"Air conditioner not working\", \"priority\": \"Urgent\"}",
        "name": "gr3",
        "status": 201,
        "code": null,
        "checks": [
            [
                "$.priority",
                "eq",
                "Urgent"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-05",
        "title": "Unknown request type",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Pigeon\", \"description\": \"Carrier pigeon\"}",
        "name": null,
        "status": 400,
        "code": "GuestRequest.InvalidType",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-06",
        "title": "Unknown priority",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\", \"priority\": \"Whenever\"}",
        "name": null,
        "status": 400,
        "code": "GuestRequest.InvalidPriority",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-07",
        "title": "Empty description",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-08",
        "title": "Negative charge",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\", \"charge\": -5}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-09",
        "title": "Charge with three decimal places",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\", \"charge\": 10.123}",
        "name": null,
        "status": 400,
        "code": "Folio.TooManyDecimals",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-10",
        "title": "Stay that does not exist",
        "method": "POST",
        "path": "/api/stays/99999/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\"}",
        "name": null,
        "status": 404,
        "code": "Stay.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-11",
        "title": "A guest who has already left cannot make requests",
        "method": "POST",
        "path": "/api/stays/{{find101.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\"}",
        "name": null,
        "status": 409,
        "code": "GuestRequest.StayNotCheckedIn",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-12",
        "title": "List the open requests: urgent first, then high, then normal",
        "method": "GET",
        "path": "/api/guest-requests?propertyId=1&status=Open",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                3
            ],
            [
                "$.items[0].priority",
                "eq",
                "Urgent"
            ],
            [
                "$.items[1].priority",
                "eq",
                "High"
            ],
            [
                "$.items[2].priority",
                "eq",
                "Normal"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-13",
        "title": "Filter by type: Laundry",
        "method": "GET",
        "path": "/api/guest-requests?requestType=Laundry",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "GR-14",
        "title": "Filter by stay",
        "method": "GET",
        "path": "/api/guest-requests?stayId={{stay101b.response.body.$.items[0].id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "GR-15",
        "title": "Search the description",
        "method": "GET",
        "path": "/api/guest-requests?q=conditioner",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "GR-16",
        "title": "Unknown status in the filter",
        "method": "GET",
        "path": "/api/guest-requests?status=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "GuestRequest.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-17",
        "title": "Unknown type in the filter",
        "method": "GET",
        "path": "/api/guest-requests?requestType=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "GuestRequest.InvalidType",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-18",
        "title": "Unknown priority in the filter",
        "method": "GET",
        "path": "/api/guest-requests?priority=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "GuestRequest.InvalidPriority",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-19",
        "title": "Get one request",
        "method": "GET",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.description",
                "eq",
                "Two shirts and a suit"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-20",
        "title": "Request that does not exist",
        "method": "GET",
        "path": "/api/guest-requests/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "GuestRequest.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-21",
        "title": "Assign the laundry to the front desk user (id 2): it becomes InProgress",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": 2}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "InProgress"
            ],
            [
                "$.assignedToName",
                "eq",
                "Front Desk"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-22",
        "title": "Assign to a staff member who does not exist",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": 99999}",
        "name": null,
        "status": 400,
        "code": "GuestRequest.UnknownUser",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-23",
        "title": "Assign with user id 0",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": 0}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-24",
        "title": "Front desk assigns the maintenance request to the manager (allowed)",
        "method": "POST",
        "path": "/api/guest-requests/{{gr3.response.body.$.id}}/assign",
        "auth": "f",
        "body": "{\"userId\": 1}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "InProgress"
            ],
            [
                "$.assignedToName",
                "eq",
                "Hotel Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-25",
        "title": "Filter by who it is assigned to",
        "method": "GET",
        "path": "/api/guest-requests?assignedToId=2",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].requestType",
                "eq",
                "Laundry"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-26",
        "title": "Complete the laundry: the price of 250 is added to the bill",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Completed"
            ],
            [
                "$.completedAt",
                "exists",
                null
            ],
            [
                "$.charge",
                "eq",
                250
            ],
            [
                "$.chargePosted",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "GR-27",
        "title": "The folio has the new line: balance 1750",
        "method": "GET",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/folio",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.lines",
                "len",
                2
            ],
            [
                "$.lines[1].type",
                "eq",
                "ServiceCharge"
            ],
            [
                "$.lines[1].description",
                "eq",
                "Laundry: Two shirts and a suit"
            ],
            [
                "$.lines[1].postedBy",
                "eq",
                "Hotel Manager"
            ],
            [
                "$.balance",
                "eq",
                1750
            ]
        ],
        "section": null
    },
    {
        "id": "GR-28",
        "title": "Complete it again",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 409,
        "code": "GuestRequest.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-29",
        "title": "Assign a completed request",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": 1}",
        "name": null,
        "status": 409,
        "code": "GuestRequest.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-30",
        "title": "Cancel a completed request",
        "method": "POST",
        "path": "/api/guest-requests/{{gr1.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "GuestRequest.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-31",
        "title": "Complete the towels and set the real price, 100.50",
        "method": "POST",
        "path": "/api/guest-requests/{{gr2.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{\"charge\": 100.5}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Completed"
            ],
            [
                "$.charge",
                "eq",
                100.5
            ],
            [
                "$.chargePosted",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "GR-32",
        "title": "The folio now has 3 lines: balance 1850.50",
        "method": "GET",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/folio",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.lines",
                "len",
                3
            ],
            [
                "$.balance",
                "eq",
                1850.5
            ]
        ],
        "section": null
    },
    {
        "id": "GR-33",
        "title": "Complete the maintenance request with an empty body: nothing is charged",
        "method": "POST",
        "path": "/api/guest-requests/{{gr3.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Completed"
            ],
            [
                "$.chargePosted",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "GR-34",
        "title": "A wake-up call request",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Wake-up call at 6 am\"}",
        "name": "gr4",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GR-35",
        "title": "Complete it with 3 decimal places",
        "method": "POST",
        "path": "/api/guest-requests/{{gr4.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{\"charge\": 5.555}",
        "name": null,
        "status": 400,
        "code": "Folio.TooManyDecimals",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-36",
        "title": "Complete it with a negative charge",
        "method": "POST",
        "path": "/api/guest-requests/{{gr4.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{\"charge\": -5}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-37",
        "title": "Cancel it",
        "method": "POST",
        "path": "/api/guest-requests/{{gr4.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "GR-38",
        "title": "Cancel it again",
        "method": "POST",
        "path": "/api/guest-requests/{{gr4.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "GuestRequest.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-39",
        "title": "Complete a cancelled request",
        "method": "POST",
        "path": "/api/guest-requests/{{gr4.response.body.$.id}}/complete",
        "auth": "m",
        "body": "{}",
        "name": null,
        "status": 409,
        "code": "GuestRequest.Closed",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-40",
        "title": "Front desk logs a room-service request priced at 600 (allowed)",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "f",
        "body": "{\"requestType\": \"RoomService\", \"description\": \"Dinner for two\", \"charge\": 600}",
        "name": "gr5",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "GR-41",
        "title": "No token: list",
        "method": "GET",
        "path": "/api/guest-requests",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-42",
        "title": "No token: create",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": null,
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\"}",
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "GR-43",
        "title": "The guest checks out, paying 1850.50 (a request is still open)",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/check-out",
        "auth": "m",
        "body": "{\"amount\": 1850.5, \"method\": \"Cash\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.receipt.lines",
                "len",
                4
            ],
            [
                "$.receipt.balance",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "GR-44",
        "title": "The open room-service request was cancelled automatically, and not charged",
        "method": "GET",
        "path": "/api/guest-requests/{{gr5.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ],
            [
                "$.chargePosted",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "GR-45",
        "title": "The guest has left: no new requests",
        "method": "POST",
        "path": "/api/stays/{{stay101b.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\"}",
        "name": null,
        "status": 409,
        "code": "GuestRequest.StayNotCheckedIn",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-01",
        "title": "The two seeded users, sorted by name",
        "method": "GET",
        "path": "/api/users",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                2
            ],
            [
                "$.items[0].name",
                "eq",
                "Front Desk"
            ],
            [
                "$.items[0].role",
                "eq",
                "FrontDesk"
            ],
            [
                "$.items[1].email",
                "eq",
                "manager@gezana.local"
            ]
        ],
        "section": "USERS AND ROLES (part 13)"
    },
    {
        "id": "UR-02",
        "title": "Who am I (manager)",
        "method": "GET",
        "path": "/api/users/me",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.id",
                "eq",
                1
            ],
            [
                "$.name",
                "eq",
                "Hotel Manager"
            ],
            [
                "$.role",
                "eq",
                "Manager"
            ],
            [
                "$.isActive",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "UR-03",
        "title": "Create a housekeeper (the email is saved in lower case)",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Almaz Tesfaye\", \"email\": \"Almaz@Gezana.local\", \"password\": \"Clean@1234\", \"role\": \"Housekeeping\"}",
        "name": "userA",
        "status": 201,
        "code": null,
        "checks": [
            [
                "header:location",
                "exists",
                null
            ],
            [
                "$.email",
                "eq",
                "almaz@gezana.local"
            ],
            [
                "$.role",
                "eq",
                "Housekeeping"
            ],
            [
                "$.isActive",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "UR-04",
        "title": "The same email in other letters",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Someone Else\", \"email\": \"ALMAZ@gezana.local\", \"password\": \"Clean@1234\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 409,
        "code": "User.DuplicateEmail",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-05",
        "title": "Unknown role",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Chef Dawit\", \"email\": \"chef@gezana.local\", \"password\": \"Clean@1234\", \"role\": \"Chef\"}",
        "name": null,
        "status": 400,
        "code": "User.InvalidRole",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-06",
        "title": "Password too short",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Short Pass\", \"email\": \"short@gezana.local\", \"password\": \"abc1\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-07",
        "title": "Password without a digit",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"No Digit\", \"email\": \"nodigit@gezana.local\", \"password\": \"abcdefgh\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 400,
        "code": "User.WeakPassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-08",
        "title": "Password without a letter",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"No Letter\", \"email\": \"noletter@gezana.local\", \"password\": \"12345678\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 400,
        "code": "User.WeakPassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-09",
        "title": "Email that is not an email",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Bad Email\", \"email\": \"not-an-email\", \"password\": \"Clean@1234\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-10",
        "title": "Empty name",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"\", \"email\": \"noname@gezana.local\", \"password\": \"Clean@1234\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-11",
        "title": "Front desk may not create users",
        "method": "POST",
        "path": "/api/users",
        "auth": "f",
        "body": "{\"name\": \"Not Allowed\", \"email\": \"na@gezana.local\", \"password\": \"Clean@1234\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-12",
        "title": "Front desk may not list users",
        "method": "GET",
        "path": "/api/users",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-13",
        "title": "No token",
        "method": "GET",
        "path": "/api/users",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-14",
        "title": "Filter by role",
        "method": "GET",
        "path": "/api/users?role=Housekeeping",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].name",
                "eq",
                "Almaz Tesfaye"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-15",
        "title": "Filter: inactive users",
        "method": "GET",
        "path": "/api/users?isActive=false",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "UR-16",
        "title": "Search by name or email",
        "method": "GET",
        "path": "/api/users?q=almaz",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "UR-17",
        "title": "Unknown role in the filter",
        "method": "GET",
        "path": "/api/users?role=Chef",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "User.InvalidRole",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-18",
        "title": "Get one user",
        "method": "GET",
        "path": "/api/users/{{userA.response.body.$.id}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.email",
                "eq",
                "almaz@gezana.local"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-19",
        "title": "User that does not exist",
        "method": "GET",
        "path": "/api/users/99999",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 404,
        "code": "User.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-20",
        "title": "The housekeeper logs in (email typed in capitals)",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"ALMAZ@gezana.local\", \"password\": \"Clean@1234\"}",
        "name": "loginH",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "Housekeeping"
            ],
            [
                "$.name",
                "eq",
                "Almaz Tesfaye"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-21",
        "title": "The housekeeper sees her own profile",
        "method": "GET",
        "path": "/api/users/me",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "Housekeeping"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-22",
        "title": "A housekeeper may not list users",
        "method": "GET",
        "path": "/api/users",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-23",
        "title": "A housekeeper may not read guests",
        "method": "GET",
        "path": "/api/guests",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-24",
        "title": "A housekeeper may not read reservations",
        "method": "GET",
        "path": "/api/reservations",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-25",
        "title": "A housekeeper may not read bills",
        "method": "GET",
        "path": "/api/folios/1",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-26",
        "title": "A housekeeper may not read the stays",
        "method": "GET",
        "path": "/api/stays",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-27",
        "title": "A housekeeper may not read availability and prices",
        "method": "GET",
        "path": "/api/availability?propertyId=1&checkIn={{today}}&checkOut={{tomorrow}}",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-28",
        "title": "A housekeeper may not read the day sheet",
        "method": "GET",
        "path": "/api/reports/day-sheet?propertyId=1",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-29",
        "title": "A housekeeper may see the rooms",
        "method": "GET",
        "path": "/api/rooms?propertyId=1",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                8
            ]
        ],
        "section": null
    },
    {
        "id": "UR-30",
        "title": "Rooms by status now: 4 dirty, 4 clean",
        "method": "GET",
        "path": "/api/rooms/summary",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.Dirty",
                "eq",
                4
            ],
            [
                "$.Clean",
                "eq",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "UR-31",
        "title": "The housekeeper cleans room 101",
        "method": "PATCH",
        "path": "/api/rooms/1/status",
        "auth": "loginH",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-32",
        "title": "A housekeeper may not put a room out of service",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "loginH",
        "body": "{\"status\": \"OutOfService\"}",
        "name": null,
        "status": 403,
        "code": "Room.StatusNotAllowed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-33",
        "title": "Unknown room status",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "loginH",
        "body": "{\"status\": \"Sparkling\"}",
        "name": null,
        "status": 400,
        "code": "Room.InvalidStatus",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-34",
        "title": "A housekeeper may not log guest requests",
        "method": "POST",
        "path": "/api/stays/1/requests",
        "auth": "loginH",
        "body": "{\"requestType\": \"Other\", \"description\": \"Something\"}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-35",
        "title": "A new guest books a Standard room for tonight",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "bookE",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-36",
        "title": "Check-in uses the room the housekeeper just cleaned",
        "method": "POST",
        "path": "/api/reservations/{{bookE.response.body.$.id}}/check-in",
        "auth": "m",
        "body": "{\"idType\": \"NationalId\", \"idNumber\": \"ET9988776655\", \"issuingCountry\": \"Ethiopia\", \"expiryDate\": \"2032-05-01\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.stays[0].roomNo",
                "eq",
                "101"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-37",
        "title": "Find the guest in room 101",
        "method": "GET",
        "path": "/api/stays?propertyId=1&status=CheckedIn&q=101",
        "auth": "m",
        "body": null,
        "name": "stay101d",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "UR-38",
        "title": "The manager logs a laundry request priced at 80",
        "method": "POST",
        "path": "/api/stays/{{stay101d.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Laundry\", \"description\": \"One dress\", \"charge\": 80}",
        "name": "grH",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-39",
        "title": "The housekeeper cannot complete a request that is not assigned to her",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/complete",
        "auth": "loginH",
        "body": "{}",
        "name": null,
        "status": 403,
        "code": "GuestRequest.NotAssignedToYou",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-40",
        "title": "The manager assigns it to the housekeeper",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": {{userA.response.body.$.id}}}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "InProgress"
            ],
            [
                "$.assignedToName",
                "eq",
                "Almaz Tesfaye"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-41",
        "title": "A housekeeper may not change the price",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/complete",
        "auth": "loginH",
        "body": "{\"charge\": 10}",
        "name": null,
        "status": 403,
        "code": "GuestRequest.PriceNotAllowed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-42",
        "title": "The housekeeper completes it: the set price goes on the bill",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/complete",
        "auth": "loginH",
        "body": "{}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Completed"
            ],
            [
                "$.charge",
                "eq",
                80
            ],
            [
                "$.chargePosted",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "UR-43",
        "title": "The bill shows the 80: balance 1580",
        "method": "GET",
        "path": "/api/stays/{{stay101d.response.body.$.items[0].id}}/folio",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.lines",
                "len",
                2
            ],
            [
                "$.balance",
                "eq",
                1580
            ]
        ],
        "section": null
    },
    {
        "id": "UR-44",
        "title": "The housekeeper lists her own requests",
        "method": "GET",
        "path": "/api/guest-requests?assignedToId={{userA.response.body.$.id}}",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].status",
                "eq",
                "Completed"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-45",
        "title": "The housekeeper may read one request",
        "method": "GET",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.description",
                "eq",
                "One dress"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-46",
        "title": "A housekeeper may not assign requests",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/assign",
        "auth": "loginH",
        "body": "{\"userId\": 1}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-47",
        "title": "A housekeeper may not cancel requests",
        "method": "POST",
        "path": "/api/guest-requests/{{grH.response.body.$.id}}/cancel",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-48",
        "title": "The manager logs a towels request",
        "method": "POST",
        "path": "/api/stays/{{stay101d.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Housekeeping\", \"description\": \"Extra towels\"}",
        "name": "grQ",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-49",
        "title": "The manager assigns it to himself",
        "method": "POST",
        "path": "/api/guest-requests/{{grQ.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": 1}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.assignedToName",
                "eq",
                "Hotel Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-50",
        "title": "A request assigned to somebody else cannot be completed by the housekeeper",
        "method": "POST",
        "path": "/api/guest-requests/{{grQ.response.body.$.id}}/complete",
        "auth": "loginH",
        "body": "{}",
        "name": null,
        "status": 403,
        "code": "GuestRequest.NotAssignedToYou",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-51",
        "title": "The manager changes the housekeeper into a front desk user",
        "method": "PUT",
        "path": "/api/users/{{userA.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Almaz Tesfaye\", \"email\": \"almaz@gezana.local\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "FrontDesk"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-52",
        "title": "Her old token is refused, because her role changed",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "loginH",
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-53",
        "title": "She logs in again and gets the new role",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"almaz@gezana.local\", \"password\": \"Clean@1234\"}",
        "name": "loginA2",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "FrontDesk"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-54",
        "title": "The new token works",
        "method": "GET",
        "path": "/api/users/me",
        "auth": "loginA2",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "FrontDesk"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-55",
        "title": "Change her email to the manager's",
        "method": "PUT",
        "path": "/api/users/{{userA.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Almaz Tesfaye\", \"email\": \"manager@gezana.local\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 409,
        "code": "User.DuplicateEmail",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-56",
        "title": "Update with an unknown role",
        "method": "PUT",
        "path": "/api/users/{{userA.response.body.$.id}}",
        "auth": "m",
        "body": "{\"name\": \"Almaz Tesfaye\", \"email\": \"almaz@gezana.local\", \"role\": \"Chef\"}",
        "name": null,
        "status": 400,
        "code": "User.InvalidRole",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-57",
        "title": "Update a user that does not exist",
        "method": "PUT",
        "path": "/api/users/99999",
        "auth": "m",
        "body": "{\"name\": \"Nobody\", \"email\": \"nobody@gezana.local\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 404,
        "code": "User.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-58",
        "title": "A manager cannot change his own role",
        "method": "PUT",
        "path": "/api/users/1",
        "auth": "m",
        "body": "{\"name\": \"Hotel Manager\", \"email\": \"manager@gezana.local\", \"role\": \"FrontDesk\"}",
        "name": null,
        "status": 409,
        "code": "User.CannotChangeSelf",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-59",
        "title": "A manager may save his own details when the role stays",
        "method": "PUT",
        "path": "/api/users/1",
        "auth": "m",
        "body": "{\"name\": \"Hotel Manager\", \"email\": \"manager@gezana.local\", \"role\": \"Manager\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "Manager"
            ]
        ],
        "section": null
    },
    {
        "id": "UR-60",
        "title": "A manager cannot deactivate himself",
        "method": "POST",
        "path": "/api/users/1/deactivate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "User.CannotChangeSelf",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-61",
        "title": "Create a second front desk user",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Dawit Bekele\", \"email\": \"dawit@gezana.local\", \"password\": \"Front@4321\", \"role\": \"FrontDesk\"}",
        "name": "userB",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-62",
        "title": "He logs in",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"Front@4321\"}",
        "name": "loginB",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-63",
        "title": "His token works",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "loginB",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-64",
        "title": "The manager deactivates him",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/deactivate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isActive",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "UR-65",
        "title": "His token stops working at once",
        "method": "GET",
        "path": "/api/auth/me",
        "auth": "loginB",
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-66",
        "title": "He can no longer log in",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"Front@4321\"}",
        "name": null,
        "status": 401,
        "code": "Auth.InvalidCredentials",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-67",
        "title": "Deactivate again",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/deactivate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "User.AlreadyInactive",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-68",
        "title": "A request cannot be assigned to an inactive user",
        "method": "POST",
        "path": "/api/guest-requests/{{grQ.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": {{userB.response.body.$.id}}}",
        "name": null,
        "status": 400,
        "code": "GuestRequest.UnknownUser",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-69",
        "title": "The manager activates him again",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/activate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isActive",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "UR-70",
        "title": "Activate again",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/activate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 409,
        "code": "User.AlreadyActive",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-71",
        "title": "He can log in again",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"Front@4321\"}",
        "name": "loginB2",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-72",
        "title": "The manager sets him a new password",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/reset-password",
        "auth": "m",
        "body": "{\"newPassword\": \"NewPass@999\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-73",
        "title": "The old password no longer works",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"Front@4321\"}",
        "name": null,
        "status": 401,
        "code": "Auth.InvalidCredentials",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-74",
        "title": "The new password works",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"NewPass@999\"}",
        "name": "loginB3",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-75",
        "title": "Reset with a weak password",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/reset-password",
        "auth": "m",
        "body": "{\"newPassword\": \"abcdefgh\"}",
        "name": null,
        "status": 400,
        "code": "User.WeakPassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-76",
        "title": "Reset with a short password",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/reset-password",
        "auth": "m",
        "body": "{\"newPassword\": \"abc\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-77",
        "title": "Reset the password of a user that does not exist",
        "method": "POST",
        "path": "/api/users/99999/reset-password",
        "auth": "m",
        "body": "{\"newPassword\": \"NewPass@999\"}",
        "name": null,
        "status": 404,
        "code": "User.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-78",
        "title": "Front desk may not reset passwords",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/reset-password",
        "auth": "f",
        "body": "{\"newPassword\": \"NewPass@999\"}",
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-79",
        "title": "Change own password: the current one is wrong",
        "method": "POST",
        "path": "/api/users/me/change-password",
        "auth": "loginB3",
        "body": "{\"currentPassword\": \"Wrong@1234\", \"newPassword\": \"Another@555\"}",
        "name": null,
        "status": 400,
        "code": "User.WrongPassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-80",
        "title": "Change own password: the new one is the same",
        "method": "POST",
        "path": "/api/users/me/change-password",
        "auth": "loginB3",
        "body": "{\"currentPassword\": \"NewPass@999\", \"newPassword\": \"NewPass@999\"}",
        "name": null,
        "status": 400,
        "code": "User.SamePassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-81",
        "title": "Change own password: the new one is weak",
        "method": "POST",
        "path": "/api/users/me/change-password",
        "auth": "loginB3",
        "body": "{\"currentPassword\": \"NewPass@999\", \"newPassword\": \"abcdefgh\"}",
        "name": null,
        "status": 400,
        "code": "User.WeakPassword",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-82",
        "title": "Change own password",
        "method": "POST",
        "path": "/api/users/me/change-password",
        "auth": "loginB3",
        "body": "{\"currentPassword\": \"NewPass@999\", \"newPassword\": \"Another@555\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-83",
        "title": "The previous password no longer works",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"NewPass@999\"}",
        "name": null,
        "status": 401,
        "code": "Auth.InvalidCredentials",
        "checks": [],
        "section": null
    },
    {
        "id": "UR-84",
        "title": "The changed password works",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"dawit@gezana.local\", \"password\": \"Another@555\"}",
        "name": "loginB4",
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "UR-85",
        "title": "Change password without a token",
        "method": "POST",
        "path": "/api/users/me/change-password",
        "auth": null,
        "body": "{\"currentPassword\": \"Another@555\", \"newPassword\": \"Third@12345\"}",
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "UA-01",
        "title": "The manager lists the active people a request can be assigned to",
        "method": "GET",
        "path": "/api/users/assignable",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                4
            ],
            [
                "$[0].name",
                "eq",
                "Almaz Tesfaye"
            ],
            [
                "$[0].role",
                "eq",
                "FrontDesk"
            ],
            [
                "$[3].name",
                "eq",
                "Hotel Manager"
            ],
            [
                "$[3].id",
                "exists",
                null
            ]
        ],
        "section": "ASSIGNABLE STAFF (used by the frontend to assign guest requests)"
    },
    {
        "id": "UA-02",
        "title": "Front desk may list them too",
        "method": "GET",
        "path": "/api/users/assignable",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                4
            ]
        ],
        "section": null
    },
    {
        "id": "UA-03",
        "title": "Deactivate Dawit",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/deactivate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isActive",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "UA-04",
        "title": "A deactivated user is not in the list any more",
        "method": "GET",
        "path": "/api/users/assignable",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                3
            ]
        ],
        "section": null
    },
    {
        "id": "UA-05",
        "title": "Activate Dawit again",
        "method": "POST",
        "path": "/api/users/{{userB.response.body.$.id}}/activate",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isActive",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "UA-06",
        "title": "No token",
        "method": "GET",
        "path": "/api/users/assignable",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "NT-01",
        "title": "Create a housekeeper, Mulu",
        "method": "POST",
        "path": "/api/users",
        "auth": "m",
        "body": "{\"name\": \"Mulu Alemu\", \"email\": \"mulu@gezana.local\", \"password\": \"Clean@7777\", \"role\": \"Housekeeping\"}",
        "name": "userM",
        "status": 201,
        "code": null,
        "checks": [],
        "section": "NOTIFICATIONS (part 14)"
    },
    {
        "id": "NT-02",
        "title": "Mulu logs in",
        "method": "POST",
        "path": "/api/auth/login",
        "auth": null,
        "body": "{\"email\": \"mulu@gezana.local\", \"password\": \"Clean@7777\"}",
        "name": "loginM",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.role",
                "eq",
                "Housekeeping"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-03",
        "title": "Her inbox starts empty",
        "method": "GET",
        "path": "/api/notifications",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "NT-04",
        "title": "Her unread count is 0",
        "method": "GET",
        "path": "/api/notifications/unread-count",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.count",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "NT-05",
        "title": "Front desk marks the dirty room 103 clean",
        "method": "PATCH",
        "path": "/api/rooms/3/status",
        "auth": "f",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-06",
        "title": "The front desk is told the room is ready",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "RoomClean"
            ],
            [
                "$.items[0].title",
                "eq",
                "Room 103 is clean and ready"
            ],
            [
                "$.items[0].detail",
                "eq",
                "Standard, floor 1"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/rooms"
            ],
            [
                "$.items[0].isRead",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "NT-07",
        "title": "The manager is not told about a clean room",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "neq",
                "RoomClean"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-08",
        "title": "An urgent request is logged for the guest in room 101",
        "method": "POST",
        "path": "/api/stays/{{stay101d.response.body.$.items[0].id}}/requests",
        "auth": "m",
        "body": "{\"requestType\": \"Maintenance\", \"description\": \"Water leak in the bathroom\", \"priority\": \"Urgent\"}",
        "name": "grU",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "NT-09",
        "title": "The front desk is told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "UrgentRequest"
            ],
            [
                "$.items[0].title",
                "eq",
                "Urgent request: Maintenance, room 101"
            ],
            [
                "$.items[0].detail",
                "eq",
                "Water leak in the bathroom"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/requests"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-10",
        "title": "The manager is told too",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "UrgentRequest"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-11",
        "title": "The request is assigned to Mulu",
        "method": "POST",
        "path": "/api/guest-requests/{{grU.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": {{userM.response.body.$.id}}}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "InProgress"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-12",
        "title": "Mulu is told about her new work",
        "method": "GET",
        "path": "/api/notifications",
        "auth": "loginM",
        "body": null,
        "name": "inboxM",
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ],
            [
                "$.items[0].kind",
                "eq",
                "RequestAssigned"
            ],
            [
                "$.items[0].title",
                "eq",
                "New request: Maintenance, room 101"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/requests"
            ],
            [
                "$.items[0].isRead",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "NT-13",
        "title": "Her unread count is 1",
        "method": "GET",
        "path": "/api/notifications/unread-count",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.count",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "NT-14",
        "title": "She reads it",
        "method": "POST",
        "path": "/api/notifications/{{inboxM.response.body.$.items[0].id}}/read",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.isRead",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "NT-15",
        "title": "Her unread count is 0 again",
        "method": "GET",
        "path": "/api/notifications/unread-count",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.count",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "NT-16",
        "title": "The unread list is empty",
        "method": "GET",
        "path": "/api/notifications?unreadOnly=true",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "NT-17",
        "title": "Somebody else cannot read her notification",
        "method": "POST",
        "path": "/api/notifications/{{inboxM.response.body.$.items[0].id}}/read",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 404,
        "code": "Notification.NotFound",
        "checks": [],
        "section": null
    },
    {
        "id": "NT-18",
        "title": "Front desk marks everything as read",
        "method": "POST",
        "path": "/api/notifications/read-all",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.updated",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "NT-19",
        "title": "The front desk has nothing unread",
        "method": "GET",
        "path": "/api/notifications/unread-count",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.count",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "NT-20",
        "title": "Assigning to the same person again",
        "method": "POST",
        "path": "/api/guest-requests/{{grU.response.body.$.id}}/assign",
        "auth": "m",
        "body": "{\"userId\": {{userM.response.body.$.id}}}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "NT-21",
        "title": "It does not tell her twice",
        "method": "GET",
        "path": "/api/notifications",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.total",
                "eq",
                1
            ]
        ],
        "section": null
    },
    {
        "id": "NT-22",
        "title": "A booking for a future date",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"2029-05-01\", \"checkOut\": \"2029-05-03\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 1}]}",
        "name": "bookN",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "NT-23",
        "title": "It is cancelled",
        "method": "POST",
        "path": "/api/reservations/{{bookN.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-24",
        "title": "The front desk is told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "BookingCancelled"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/reservations"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-25",
        "title": "The manager is told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "BookingCancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-26",
        "title": "The manager puts room 104 out of service",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "m",
        "body": "{\"status\": \"OutOfService\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "OutOfService"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-27",
        "title": "The front desk is told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "RoomOutOfService"
            ],
            [
                "$.items[0].title",
                "eq",
                "Room 104 is out of service"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-28",
        "title": "The manager is told too",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "RoomOutOfService"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-29",
        "title": "Room 104 goes back to dirty",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "m",
        "body": "{\"status\": \"Dirty\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Dirty"
            ]
        ],
        "section": null
    },
    {
        "id": "NT-30",
        "title": "No token: list",
        "method": "GET",
        "path": "/api/notifications",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "NT-31",
        "title": "No token: unread count",
        "method": "GET",
        "path": "/api/notifications/unread-count",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "AL-01",
        "title": "Front desk may not run the checks",
        "method": "POST",
        "path": "/api/notifications/run-checks",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 403,
        "code": "Auth.Forbidden",
        "checks": [],
        "section": "ALERTS AND THE NEEDED-TODAY FLAG (part 15)"
    },
    {
        "id": "AL-02",
        "title": "A date that is not a date",
        "method": "POST",
        "path": "/api/notifications/run-checks?date=banana",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [],
        "section": null
    },
    {
        "id": "AL-03",
        "title": "Nothing to report yet",
        "method": "POST",
        "path": "/api/notifications/run-checks",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.created",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "AL-04",
        "title": "A booking for three Standard rooms today (only 2 are clean)",
        "method": "POST",
        "path": "/api/reservations",
        "auth": "m",
        "body": "{\"propertyId\": 1, \"guestId\": {{guestA.response.body.$.id}}, \"source\": \"Phone\", \"checkIn\": \"{{today}}\", \"checkOut\": \"{{tomorrow}}\", \"items\": [{\"roomTypeId\": 1, \"ratePlanId\": 1, \"quantity\": 3}]}",
        "name": "bookS",
        "status": 201,
        "code": null,
        "checks": [],
        "section": null
    },
    {
        "id": "AL-05",
        "title": "The check finds the shortage: one alert for the desk, one for housekeeping",
        "method": "POST",
        "path": "/api/notifications/run-checks",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.created",
                "eq",
                2
            ]
        ],
        "section": null
    },
    {
        "id": "AL-06",
        "title": "The front desk is told what is missing",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "NoCleanRoom"
            ],
            [
                "$.items[0].title",
                "eq",
                "Arriving today, 1 more clean Standard room needed"
            ],
            [
                "$.items[0].detail",
                "eq",
                "Abebe Kebede"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/checkin"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-07",
        "title": "Housekeeping is told which rooms to clean, without any guest name",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "NoCleanRoom"
            ],
            [
                "$.items[0].title",
                "eq",
                "A Standard room is needed today"
            ],
            [
                "$.items[0].detail",
                "eq",
                "Rooms to clean: 104"
            ],
            [
                "$.items[0].linkPath",
                "eq",
                "/rooms"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-08",
        "title": "The manager is not told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "neq",
                "NoCleanRoom"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-09",
        "title": "Running the check again creates nothing",
        "method": "POST",
        "path": "/api/notifications/run-checks",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.created",
                "eq",
                0
            ]
        ],
        "section": null
    },
    {
        "id": "AL-10",
        "title": "The housekeeper sees that room 104 is needed today, but not why",
        "method": "GET",
        "path": "/api/rooms?status=Dirty",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                2
            ],
            [
                "$[0].roomNo",
                "eq",
                "104"
            ],
            [
                "$[0].neededToday",
                "eq",
                true
            ],
            [
                "$[1].roomNo",
                "eq",
                "203"
            ],
            [
                "$[1].neededToday",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "AL-11",
        "title": "The front desk sees the same flag",
        "method": "GET",
        "path": "/api/rooms?status=Dirty",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$[0].neededToday",
                "eq",
                true
            ]
        ],
        "section": null
    },
    {
        "id": "AL-12",
        "title": "Room 104 is cleaned",
        "method": "PATCH",
        "path": "/api/rooms/4/status",
        "auth": "f",
        "body": "{\"status\": \"Clean\"}",
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Clean"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-13",
        "title": "The flag is gone: three clean rooms are enough",
        "method": "GET",
        "path": "/api/rooms?status=Dirty",
        "auth": "loginM",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$",
                "len",
                1
            ],
            [
                "$[0].roomNo",
                "eq",
                "203"
            ],
            [
                "$[0].neededToday",
                "eq",
                false
            ]
        ],
        "section": null
    },
    {
        "id": "AL-14",
        "title": "Preview tomorrow: the check runs for that date",
        "method": "POST",
        "path": "/api/notifications/run-checks?date={{tomorrow}}",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.created",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "AL-15",
        "title": "Whoever leaves tomorrow with money due is reported to the front desk",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "f",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "eq",
                "OwesAtDeparture"
            ],
            [
                "$.items[0].title",
                "eq",
                "Leaving today with money due: room 101"
            ],
            [
                "$.items[0].detail",
                "eq",
                "Abebe Kebede, 1580 ETB"
            ],
            [
                "$.items[0].linkPath",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "AL-16",
        "title": "The manager is not told",
        "method": "GET",
        "path": "/api/notifications?pageSize=1",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.items[0].kind",
                "neq",
                "OwesAtDeparture"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-17",
        "title": "The test booking is cancelled",
        "method": "POST",
        "path": "/api/reservations/{{bookS.response.body.$.id}}/cancel",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "$.status",
                "eq",
                "Cancelled"
            ]
        ],
        "section": null
    },
    {
        "id": "AL-18",
        "title": "No token",
        "method": "POST",
        "path": "/api/notifications/run-checks",
        "auth": null,
        "body": null,
        "name": null,
        "status": 401,
        "code": "Auth.Unauthorized",
        "checks": [],
        "section": null
    },
    {
        "id": "MW-01",
        "title": "Broken JSON in the body",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "m",
        "body": "{ \"name\": ",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [
            [
                "$.traceId",
                "exists",
                null
            ]
        ],
        "section": "MIDDLEWARE AND VALIDATION"
    },
    {
        "id": "MW-02",
        "title": "A validation error lists the fields",
        "method": "POST",
        "path": "/api/amenities",
        "auth": "m",
        "body": "{\"name\": \"\", \"category\": \"\"}",
        "name": null,
        "status": 400,
        "code": "Validation.Failed",
        "checks": [
            [
                "$.errors",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "MW-03",
        "title": "Every answer carries an X-Trace-Id header",
        "method": "GET",
        "path": "/api/amenities",
        "auth": "m",
        "body": null,
        "name": null,
        "status": 200,
        "code": null,
        "checks": [
            [
                "header:x-trace-id",
                "exists",
                null
            ]
        ],
        "section": null
    },
    {
        "id": "MW-04",
        "title": "An unexpected error becomes clean JSON (development only)",
        "method": "GET",
        "path": "/api/debug/error",
        "auth": null,
        "body": null,
        "name": null,
        "status": 500,
        "code": "Server.Error",
        "checks": [
            [
                "$.traceId",
                "exists",
                null
            ]
        ],
        "section": null
    }
];

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };
const host = opt('host', 'http://localhost:5224').replace(/\/$/, '');
const stopOnFail = args.includes('--stop');

// "Today" follows the hotel's clock (UTC+3), like the API does
const hotelDay = (plus) => new Date(Date.now() + 3 * 3600 * 1000 + plus * 86400000).toISOString().slice(0, 10);
const vars = { today: opt('today', hotelDay(0)), tomorrow: '', dayAfter: '' };
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
vars.tomorrow = addDays(vars.today, 1);
vars.dayAfter = addDays(vars.today, 2);

const responses = {};
const c = { green: s => `\x1b[32m${s}\x1b[0m`, red: s => `\x1b[31m${s}\x1b[0m`, dim: s => `\x1b[90m${s}\x1b[0m`, bold: s => `\x1b[1m${s}\x1b[0m` };

function lookup(o, key) {
    if (o === null || typeof o !== 'object') return undefined;
    if (key in o) return o[key];
    const k = Object.keys(o).find(x => x.toLowerCase() === key.toLowerCase());
    return k === undefined ? undefined : o[k];
}
function getPath(obj, path) {
    let cur = obj;
    const tokens = path.replace(/^\$/, '').match(/\.[A-Za-z0-9_]+|\[\d+\]/g) || [];
    for (const tk of tokens) {
        if (cur === undefined || cur === null) return undefined;
        cur = tk.startsWith('[') ? cur[Number(tk.slice(1, -1))] : lookup(cur, tk.slice(1));
    }
    return cur;
}
function subst(text) {
    return text.replace(/\{\{([A-Za-z0-9_]+)(?:\.response\.body\.(\$[^}]*))?\}\}/g, (m, name, path) => {
        if (path) {
            const r = responses[name];
            if (!r) throw new Error(`needs the answer of "${name}", which was never received`);
            const v = getPath(r.body, path);
            if (v === undefined || v === null) throw new Error(`could not read ${path} from the answer of "${name}"`);
            return String(v);
        }
        if (name in vars) return vars[name];
        throw new Error(`unknown variable ${name}`);
    });
}
const same = (a, b) => (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) < 1e-9 : a === b;

function runCheck([path, op, expected], res) {
    if (path.startsWith('header:')) {
        const h = res.headers.get(path.slice(7));
        return h !== null ? null : `header ${path.slice(7)} is missing`;
    }
    const actual = getPath(res.body, path);
    if (op === 'exists') return actual !== undefined && actual !== null ? null : `${path} is missing`;
    if (op === 'len') return Array.isArray(actual) && actual.length === expected ? null : `${path} should have ${expected} items but is ${Array.isArray(actual) ? actual.length + ' items' : JSON.stringify(actual)}`;
    if (op === 'neq') return !same(actual, expected) ? null : `${path} should not be ${JSON.stringify(expected)}`;
    if (op === 'eq') return same(actual, expected) ? null : `${path} should be ${JSON.stringify(expected)} but is ${JSON.stringify(actual)}`;
    return `unknown check ${op}`;
}

function token(role) {
    const r = responses[role === 'm' ? 'login' : role === 'f' ? 'login2' : role];
    const t = r && r.body && r.body.token;
    if (!t) throw new Error('no login token (the login test failed)');
    return t;
}

let pass = 0, fail = 0;
const failures = [];
let lastSection = null;

for (const t of TESTS) {
    if (t.section && t.section !== lastSection) { console.log('\n' + c.bold('== ' + t.section)); }
    if (t.section) lastSection = t.section;

    const problems = [];
    let res = { status: 0, body: null, headers: new Headers(), text: '' };
    try {
        const url = host + subst(t.path);
        const headers = {};
        if (t.auth === 'bad') headers['Authorization'] = 'Bearer not.a.real.token';
        else if (t.auth) headers['Authorization'] = 'Bearer ' + token(t.auth);
        let body;
        if (t.body !== null) { body = subst(t.body); headers['Content-Type'] = 'application/json'; }
        const r = await fetch(url, { method: t.method, headers, body });
        const text = await r.text();
        let json = null; try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
        res = { status: r.status, body: json, headers: r.headers, text };
    } catch (e) {
        problems.push(e.cause && e.cause.code === 'ECONNREFUSED' ? `cannot reach ${host}. Is the API running?` : e.message);
        if (e.cause && e.cause.code === 'ECONNREFUSED') { console.log(c.red(`\nCannot reach ${host}. Start the API with dotnet run and try again.`)); process.exit(2); }
    }
    if (t.name) responses[t.name] = res;

    if (!problems.length) {
        if (res.status !== t.status) problems.push(`status should be ${t.status} but is ${res.status}`);
        if (t.code) { const code = res.body && res.body.code; if (code !== t.code) problems.push(`code should be ${t.code} but is ${code}`); }
        for (const chk of t.checks) { const p = runCheck(chk, res); if (p) problems.push(p); }
    }

    if (problems.length) {
        fail++; failures.push({ t, problems, res });
        console.log(c.red('FAIL ') + t.id + ' ' + t.title);
        for (const p of problems) console.log('       ' + c.red(p));
        if (res.text) console.log('       ' + c.dim('answer: ' + res.text.slice(0, 300).replace(/\s+/g, ' ')));
        if (stopOnFail) break;
    } else {
        pass++;
        console.log(c.green('PASS ') + t.id + ' ' + c.dim(t.title));
    }
}

console.log('\n' + c.bold(`Result: ${pass} passed, ${fail} failed`));
if (fail) {
    console.log('\nFailed tests: ' + failures.map(f => f.t.id).join(', '));
    console.log(c.dim('A failure can make later tests fail too (they use its answer). Fix the first one first.'));
}
process.exit(fail ? 1 : 0);
