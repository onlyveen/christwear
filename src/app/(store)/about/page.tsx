import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Our story" };

export default function AboutPage() {
  return (
    <ContentPage title="Our story">
      <p className="wordmark text-3xl leading-tight">{site.tagline}.</p>
      <p>
        {site.name} started with a simple idea: faith doesn&apos;t have to be hidden away. It can be bold, joyful and
        worn every day. Every design carries a word of scripture or a reminder of whose we are.
      </p>
      <h2>Made to order</h2>
      <p>We print in small batches based on pre-orders, so nothing is wasted and every tee is checked before it ships.</p>
      <h2>Who&apos;s behind it</h2>
      <p>
        Hi, I&apos;m {site.owner.name}. I&apos;m a homemaker and a follower of Jesus, and my heart is to spread the Word and
        make the gospel known.
      </p>
      <p>
        {site.name} grew out of that. A tee can go where a sermon can&apos;t: to college, to the office, to the gym, to coffee
        with friends. Every design is a small, joyful way to carry the gospel with you and start a conversation about Jesus.
      </p>
      <p>
        Being a cool Christian isn&apos;t about being trendy. It&apos;s about living your faith openly and with joy, every
        single day.
      </p>
      <p>
        {site.signOff}
        <br />
        {site.owner.name}
      </p>
    </ContentPage>
  );
}
