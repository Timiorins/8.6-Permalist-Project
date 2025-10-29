import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import env from "dotenv";

const app = express();
const port = 3000;
env.config();

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});
db.connect(); 

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let items = [];


app.get("/", async (req, res) => {

  try {
    const pad = (n) => n.toString().padStart(2, '0');

    const formatDate = (dateObj) => {
      return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ` +
            `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}:${pad(dateObj.getSeconds())}`;
    };

    const result = await db.query("SELECT * FROM items ORDER BY id ASC");

    const items = result.rows.map(item => ({
      ...item,
      record_date: formatDate(new Date(item.record_date))  // ✅ format before sending
    }));

    res.render("index.ejs", {
    listTitle: "Today",
    listItems: items,
  });
  } catch (err) {
    console.log(err);
  }
}); 

app.post("/add", async (req, res) => {
  const item = req.body.newItem;

  try {
      await db.query("INSERT INTO items (title) VALUES ($1)", [item]);
      res.redirect("/");
  } catch (err) {
    console.log(err);
  }
});

app.post("/edit", async (req, res) => {
  const id = req.body.updatedItemId;
  const item = req.body.updatedItemTitle;
  const date = new Date();

  // Format date to YYYY-MM-DD HH:MM:SS (no milliseconds)
  const pad = n => n.toString().padStart(2, '0');

  const formatted = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
                    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  
  try { await db.query(
    "UPDATE items SET title = ($1), record_date =($2) WHERE id = $3",
    [item, formatted, id]);
    res.redirect("/");
  } catch (err){
    console.log(err)
  }
});

app.post("/delete", async (req, res) => {
  const idDel = req.body.deleteItemId;
  try { await db.query(
    "DELETE FROM items WHERE id = $1",
    [idDel]);
    res.redirect("/");
  } catch(err){
    console.log(err);
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
