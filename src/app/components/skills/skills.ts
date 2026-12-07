import { Component, ChangeDetectionStrategy } from '@angular/core';


interface Skill {
  name: string;
  category: string;
  icon?: string;
}

interface SkillCategory {
  title: string;
  icon?: string; // Category icon
  skills: Skill[];
}

@Component({
  selector: 'app-skills',
  imports: [],
  templateUrl: './skills.html',
  changeDetection: ChangeDetectionStrategy.Default,
  styleUrls: ['./skills.css']
})
export class Skills {
  public activeCategory: string = 'Frontend Development'; // Track active filter category

  /**
   * This component represents the skills section of the portfolio.
   * It displays various skill categories and their respective skills.
   */
  public readonly skillCategories: SkillCategory[] = [
    {
      title: 'Frontend Development',
      icon: '🌐',
      skills: [
        { name: 'Angular', category: 'frontend', icon: '🅰️' },
        { name: 'Python', category: 'frontend', icon: '🐍' },
        { name: 'Micro-Frontend Architecture', category: 'frontend', icon: '🏗️' },
        { name: 'TypeScript', category: 'frontend', icon: '📘' },
        { name: 'JavaScript', category: 'frontend', icon: '🟨' },
        { name: 'HTML5', category: 'frontend', icon: '🌐' },
        { name: 'CSS3/SASS', category: 'frontend', icon: '🎨' },
        { name: 'RESTful API', category: 'frontend', icon: '🔗' },
        { name: 'NgRX', category: 'frontend', icon: '🔄' },
        { name: 'Lazy Loading', category: 'frontend', icon: '⏳' },
      ]
    },
    {
      title: 'Gen AI',
      icon: '🤖',
      skills: [
        { name: 'GenAI Development', category: 'ai', icon: '🧠' },
        { name: 'Siemens LLM Integration', category: 'ai', icon: '🔗' },
        { name: 'RAG (Retrieval-Augmented Generation)', category: 'ai', icon: '💬' },
        { name: 'Multi-Agent Systems', category: 'ai', icon: '🤝' },
        { name: 'GitHub Copilot', category: 'ai', icon: '🚀' },
        { name: 'Prompt Engineering', category: 'ai', icon: '✨' },
        { name: 'Context Engineering', category: 'ai', icon: '📄' },
        { name: 'LangChain', category: 'ai', icon: '🔗' },
        { name: 'TOON', category: 'tools', icon: '🛠️' },
        { name: 'Ponytail', category: 'tools', icon: '🛠️' },
        { name: 'OKF', category: 'tools', icon: '🛠️' },
      ]
    },
    {
      title: 'Design & UX',
      icon: '🎨',
      skills: [
        { name: 'UI/UX Design', category: 'design', icon: '🎨' },
        { name: 'Responsive Design', category: 'design', icon: '📱' },
        { name: 'Figma', category: 'tools', icon: '🎨' },
        { name: 'Canva', category: 'tools', icon: '🖌️' },
        { name: 'Wireframing', category: 'design', icon: '📐' },
        { name: 'Prototyping', category: 'design', icon: '📊' },
        { name: 'Material UI', category: 'frontend', icon: '📱' },
        { name: 'Bootstrap', category: 'frontend', icon: '🅱️' }
      ]
    },
    {
      title: 'Database & Tools',
      icon: '🛠️',
      skills: [
        { name: 'PostgreSQL', category: 'database', icon: '🐘' },
        { name: 'Git', category: 'tools', icon: '📁' },
        { name: 'VS Code', category: 'tools', icon: '💻' },
        { name: 'Docker', category: 'tools', icon: '🐳' },
        { name: 'Swagger', category: 'tools', icon: '📄' }
      ]
    },
    {
      title: 'Testing & Quality Assurance',
      icon: '🧪',
      skills: [
        { name: 'Jest', category: 'testing', icon: '🧪' },
        { name: 'Jasmine', category: 'testing', icon: '🕷️' },
        { name: 'Karma', category: 'testing', icon: '🔄' },
        { name: 'Quality Assurance', category: 'testing', icon: '✅' }
      ]
    },
    {
      title: 'Soft Skills',
      icon: '🧠',
      skills: [
        { name: 'Team Collaboration', category: 'softskills', icon: '🤝' },
        { name: 'Problem Solving', category: 'softskills', icon: '🧠' },
        { name: 'Time Management', category: 'softskills', icon: '⏰' },
        { name: 'Communication', category: 'softskills', icon: '💬' },
        { name: 'Leadership', category: 'softskills', icon: '👑' }
      ]
    }
  ];
}
