import type { LearningList } from "@/data/learning/types";
import { QUESTIONS } from "@/data/questions";
import { readTopics, type Topic } from "@/lib/interview/topics";
import type { Match } from "@/lib/session/match";
import { Blanks } from "./blanks";

const NO_COURSES: LearningList = {};

function Topics({ title, topics }: { title: string; topics: readonly Topic[] }) {
  if (!topics.length) return null;
  return (
    <div>
      <h3 className="talk-title">{title}</h3>
      <dl className="topics">
        {topics.map((topic) => (
          <div key={topic.id}>
            <dt>{topic.label}</dt>
            <dd>
              <ul>
                {topic.questions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
              {topic.quote ? <p className="topic-note">About your line: “{topic.quote}”</p> : null}
              {topic.answer ? (
                <p className="topic-note">
                  You could say: <Blanks text={topic.answer} />
                </p>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** What they will probably ask, taken from the overlap and from the gaps. */
export function Talk({ match }: { match: Match }) {
  const { have, gaps } = readTopics(match.comparison, match.change, QUESTIONS, NO_COURSES);
  if (!have.length && !gaps.length) return null;
  return (
    <div id="talk" className="talk">
      <h2 className="mid">What they may ask you</h2>
      <div className="talk-columns">
        <Topics title="About what you have" topics={have} />
        <Topics title="About what is missing" topics={gaps} />
      </div>
      <p>
        Practise your answers out loud with <a href="https://understudy-interview.vercel.app">Understudy</a>, our free interview trainer.
      </p>
    </div>
  );
}
