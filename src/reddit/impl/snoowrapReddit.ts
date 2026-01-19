import { RedditInterface } from "../RedditInterface";
import fetch from "node-fetch";

export class AuthlessReddit implements RedditInterface {
  private baseUrl: string;

  constructor() {
    this.baseUrl = "https://www.reddit.com";
  }

  async getPost(id: string): Promise<any> {
    const url = `${this.baseUrl}/comments/${id}.json`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Error fetching post ${id}: ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    return data[0].data.children[0].data;
  }

  async getTextOnlyPostFromList(
    subreddits: string[],
    category: "hot" | "new" | "top" = "hot",
    postLimit: number = 30
  ): Promise<any> {
    for (const subName of subreddits) {
      const url = `${this.baseUrl}/r/${subName}/${category}.json?limit=${postLimit}`;

      try {
        const response = await fetch(url);
        if (!response.ok) {
          console.error(`Error fetching subreddit ${subName}: ${response.statusText}`);
          continue;
        }

        const data = await response.json();
        const posts = data.data.children.map((child: any) => child.data);

        const textOnlyPosts = posts.filter(
          (post: any) =>
            post.is_self &&
            !post.is_video &&
            !post.media &&
            !post.url.match(/\.(jpg|jpeg|png|gif|mp4|webm)$/i) &&
            !post.url.includes("i.redd.it") &&
            !post.url.includes("imgur.com")
        );

        if (textOnlyPosts.length > 0) {
          const randomPost =
            textOnlyPosts[Math.floor(Math.random() * textOnlyPosts.length)];
          return randomPost;
        }
      } catch (error) {
        console.error(`Error processing subreddit ${subName}:`, error);
      }
    }

    console.log("No text-only post found in the given list.");
    return null;
  }

  async getTopComments(postId: string, count: number = 5): Promise<any[]> {
    const url = `${this.baseUrl}/comments/${postId}.json`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`Error fetching comments for post ${postId}: ${response.statusText}`);
      return [];
    }

    const data = await response.json();
    const comments = data[1].data.children.map((child: any) => child.data);

    const filteredComments = comments.filter(
      (comment: any) =>
        comment.body &&
        comment.body !== "[deleted]" &&
        comment.body !== "[removed]" &&
        comment.body.length <= 500 &&
        comment.ups >= 10
    );

    return filteredComments.slice(0, count);
  }
}