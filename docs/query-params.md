# Query Params:

## Filter

There are several API endpoints have implicit query params that gives different data.
For adding operators such as `Not Equal`, `Great Than`, and more others, we have implements kind of implicit operators within query filters.

There are only ten supported operator:
**eq**: Equal

```url
BASE_URL/feature?title=[eq]Nodejs
```

or simply use the default one:

```url
BASE_URL/feature?title=Nodejs
```

**ne**: Not Equal

```url
BASE_URL/feature?title=[ne]Nodejs
```

**gt**: Great Than

```url
BASE_URL/feature?year=[gt]2023
```

**gte**: Great Than or Equal

```url
BASE_URL/feature?year=[gte]2023
```

**lt**: Less Than

```url
BASE_URL/feature?year=[lt]2023
```

**lte**: Less Than or Equal

```url
BASE_URL/feature?year=[lte]2023
```

**like**

```url
BASE_URL/feature?title=[like]Node
```

**ilike**

```url
BASE_URL/feature?title=[ilike]Node
```

**in**

```url
BASE_URL/feature?title=[in]Node,JavaScript,Python
```

**notIn**

```url
BASE_URL/feature?title=[notIn]Node,JavaScript,Python
```
