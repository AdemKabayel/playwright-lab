import { test as base, expect } from '@playwright/test';


const email = process.env.CONDUIT_EMAIL!;
const password = process.env.CONDUIT_PASSWORD!;

type Article = { slug: string; title: string };


export const test = base.extend<{ article: Article }>({
article: async ({ request }, use) => {
// 1. Log in and get a token.
const loginResponse = await request.post(
    'https://conduit-api.bondaracademy.com/api/users/login',
    {
      data: {
        user: {
          email: email,
          password: password
        },
      },
    }
  );

  expect(loginResponse.status()).toEqual(200);
   const responseLoginJSON = await loginResponse.json();
   const token =  responseLoginJSON.user.token;
// 2. Create an article with a unique title. Check the status.


const title = `Api fixture ${Date.now()}`;
const newArticleResponse = await request.post(
    'https://conduit-api.bondaracademy.com/api/articles/',
    {
        data: {
            article: {
                title: title,
                description: 'testing api fixture',
                body: 'test body',
                tagList: [],
        },
    },
            headers: {
                Authorization: `Token ${token}`
        },
    }
)

  expect(newArticleResponse.status()).toEqual(201);

// 3. Save its slug and title as `article`.

const responseArticleJSON = await newArticleResponse.json(); 
const slug = responseArticleJSON.article.slug;

const article: Article = { slug: slug, title: title };




// 4. await use(article);

// "Everything before `use()` is setup, everything after `use()` is teardown.
//  Teardown runs even if the test fails, so test data doesn't leak."
await use(article);

// 5. Delete the article and check the result.

const deleteArticle = await request.delete(
    `https://conduit-api.bondaracademy.com/api/articles/${article.slug}`,
    {
      headers: {
        Authorization: `Token ${token}`
      }
    }
  );

  expect(deleteArticle.status()).toEqual(204);

},
});
// In the test: GET the article, then check its status and fields.
// Next: try it without a token. Check the API's expected status.

 test('GET article returns the article created by the fixture', async ({ request, article }) => {

  const response = await request.get(`https://conduit-api.bondaracademy.com/api/articles/${article.slug}`);

  expect(response.status()).toBe(200);

    const body = await response.json();

  expect(body.article.slug).toBe(article.slug);
  expect(body.article.title).toBe(article.title);
});


test('creating an article without a token returns 401', async ({ request }) => {
  const response = await request.post('https://conduit-api.bondaracademy.com/api/articles/', {
    data: {
      article: {
        title: `No token ${Date.now()}`,
        description: 'no token test',
        body: 'test body',
        tagList: [],
      },
    },
    // no headers → no token
  });

  expect(response.status()).toBe(401);
});