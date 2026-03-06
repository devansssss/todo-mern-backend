require('dns').setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config();

const express = require('express');
const app = express();
const Todo = require('./models/Todo');
const authRoutes = require('./routes/auth')
const protect = require('./middleware/auth')

app.use(express.json());


const mongoose = require('mongoose');

const mongoUri = process.env.MONGODB_URI;
console.log('connecting to', mongoUri);

mongoose.connect(mongoUri)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('Connection failed:', err.message));


const cors = require('cors')
app.use(cors({ origin: 'http://localhost:5173' }))


app.get('/todos',protect ,async (req, res) => {
  let {page, pagesize,search,priority,status, user} = req.query;
  try {
    page = parseInt(page,10) || 1;
    pagesize = parseInt(pagesize,10) || 20;
    const match = {}
    if(search) match.title = {$regex: search, $options: 'i'}
    if(priority) match.priority = priority;
    if(status) match.status = status;
    match.user = req.user._id;
    const todo = await Todo.aggregate([
      {$match : match},
      {$sort : {_id: -1}},
      {
        $facet: {
          metadata : [{$count : 'totalCount'}],
          data: [{$skip : (page-1)*pagesize}, {$limit: pagesize}],
        },
      },
    ]);
    return res.status(200).json({
      data: todo[0].data,
      totalCount: todo[0].metadata[0]?.totalCount,
      page,
      pagesize
    })
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch todos." });
  }
});




app.post('/todos', protect ,async (req, res) => {
  const title = req.body.title;
  if (!title) return res.status(400).json({ error: "title is required." });
  
  try {
    const newTodo = new Todo({
      title: req.body.title,
      priority: req.body.priority,
      status: req.body.status,
      description: req.body.description,
      user : req.user._id
    })
    const savedTodo = await newTodo.save();
    res.status(201).json(savedTodo);
  } catch (err) {
    console.log('error:', err.message)
    res.status(500).json({ error:err.message});
  }
});



app.put('/todos/:id', protect,async (req, res) => {
  try{
    const id = req.params.id;
    const todo = await Todo.findOne({_id: id, user: req.user._id});
    if(!todo) return res.status(404).json("not found");
    await Todo.findByIdAndUpdate(id, {title : req.body.title, status : req.body.status}, {new : true});
    return res.status(200).json({message : "Succesfully updated", todo});
  }
  catch(err){
    return res.status(500).json({error : err})
  }
});



app.delete('/todos/:id', protect,async (req,res) => {
    try{
        const id = req.params.id;
        const todo = await Todo.findOne({_id: id, user: req.user._id})
        if(!todo) return res.status(404).json({error: "not found"})
        await Todo.findByIdAndDelete(id)
        return res.status(200).json({message : "Succesfully deleted",todo});
    }
    catch(err){
        return res.status(500).json({error: err.message});
    }
})


app.use('/auth', authRoutes);




const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`server running on port ${port}`);
});