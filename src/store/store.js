import {configureStore} from '@reduxjs/toolkit'
import postSlice from './PostSlice'



const postListStore = configureStore({reducer:{
  posts: postSlice.reducer
}})

export default postListStore