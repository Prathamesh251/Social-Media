import { Form, redirect, useNavigation } from "react-router-dom";

const CreatePost = () => {

  // const { addPost } = useContext(PostListContext);
  const navigation = useNavigation();

  return (
    <>
      {navigation.state ==='submitting' && <p>Creating Your Post....</p>}
      <Form
        method="POST"
        key={Math.random}
      >
        <div className="mb-3">
          <label htmlFor="exampleInputEmail1" className="form-label">
            Title
          </label>
          <input
            type="text"
            name = 'title'
            className="form-control"
            id="title"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="exampleInputPassword1" className="form-label">
            body
          </label>
          <input
            type="text"
            name='body'
            className="form-control"
            id="body"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="exampleInputPassword1" className="form-label">
            Reactions
          </label>
          <input
            type="number"
            name='reactions'
            className="form-control"
            id="reaction"
            defaultValue={0}
          />
        </div>
        <div className="mb-3">
          <label htmlFor="exampleInputPassword1" className="form-label">
            UserID
          </label>
          <input
            type="text"
            name= 'userId'
            className="form-control"
            id="userId"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="exampleInputPassword1" className="form-label">
            tags
          </label>
          <input
            type="text"
            name = 'tags'
            className="form-control"
            id="tags"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="exampleInputPassword1" className="form-label">
            views
          </label>
          <input
            type="number"
            name='views'
            className="form-control"
            id="views"
            defaultValue={0}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={navigation.state === 'submitting'}>
          {
            navigation.state ==='submitting' ? 'Creating....' : 'Post'
          }
        </button>
      </Form>
    </>
  );
};

export const createPostAction = async ({request})=>{

  const formData = await request.formData()
  const title = formData.get('title');
  const body = formData.get('body');
  const reactions = Number(formData.get('reactions'));
  const userId = formData.get('userId');
  const tagsInput = formData.get('tags');
  const tags = tagsInput.split(' ')
  const views = Number(formData.get('views'));

  const postdata = {
      title,
      body,
      reactions: {
        likes: reactions,
        dislikes: 0,
      },
      userId,
      tags,
      views,
    };

    const response = await fetch("https://dummyjson.com/posts/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(postdata),
    })
    
    const createdpost = await response.json()
    console.log("Add Post ", createdpost)
    return redirect('/')
}

export default CreatePost;
