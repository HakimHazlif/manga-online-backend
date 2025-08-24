\*\* Database development:
If you want your changes on entities happen synchronously go to /src/config/db.ts and assing true to synchronize property

```/src/config/db.ts
const AppDataSource = new DataSource({
  ...,
  synchronize: true,
})
```
