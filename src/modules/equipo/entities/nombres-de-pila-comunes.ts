// Los nombres de pila más comunes en español, en minúscula y sin tildes (así se comparan). Sirven para sacar el nombre de quien escribió el
// suyo todo junto (`nombre-de-pila.ts`). Gana el más largo: junto a un nombre corto van sus formas largas («maria», «mariana»,
// «marianela»), para no cortar ninguno a la mitad.
const DE_ELLAS = `
abigail ada adaly adela adelaida adriana agustina aida ailin ainhoa alana alanis alba alejandra alexa alexandra alexia alicia alina
alison alisson alma alondra amalia amanda amelia ana anabel anabela anael anahi anais analia andrea angela angeles angelica angelina
angelita anita antonella antonia araceli ariadna ariana arlet aurora ayelen azucena barbara beatriz belen benita berenice bernarda
berta betina bianca blanca brenda brigida brisa camila candela candelaria carina carla carlota carmen carmina carol carolina catalina
cecilia celeste celia celina cintia clara clarisa claudia clementina concepcion constanza consuelo coral corina cristina cynthia dafne
daiana daisy dalia daniela daniella dayan dayana debora deborah delfina delia denise diana dianela dina dinora dolores dominga dora
dulce edith elba elena elia eliana eliane elisa elizabeth eloisa elsa elvira emilia emiliana emma encarnacion erica erika ernestina
esmeralda esperanza estefania estela ester esther estrella eugenia eulalia eva evangelina evelin evelyn fabiana fabiola fatima federica
felisa fernanda fiorella flavia flor florencia florinda francisca gabriela gabriella gema genoveva georgina geraldine gilda gimena gina
giovanna gisela giselle gladys gloria graciela grecia gretel guadalupe guillermina heidi helena hilda hortensia ignacia ileana ines
ingrid irene iris irma isabel isabela isabella isidora ivana ivette jacinta jacqueline jazmin jenifer jennifer jessica jimena joana
johana josefa josefina joselin joseline joselyn josselyn jovana juana judith julia juliana julieta karen karina karla katherine katia
katiuska kiara laura leila leonela leonella leonor leslie leticia lia libertad lidia lilian liliana linda lisbeth lizbeth lorena loreto
lourdes lucia luciana lucila lucinda lucrecia ludmila luisa luisana luna luz luzmarina luzmila mabel macarena madeleine magali
magdalena maite malena manuela mar marcela marcia margarita margot maria mariam mariana marianela marianella mariangel mariangeles
marianne maribel maricarmen maricel maricruz mariel mariela marielena marilena marilin marilu mariluz marilyn marina marisa marisabel
marisel marisol maritza marjorie marlen marlene marleni marleny marta martha martina matilde maura maxima mayra melina melisa melissa
mercedes meritxell mia micaela michelle milagros milena mirella miriam mirian mirta moira monica monserrat nadia nahir nancy naomi
natalia natividad nayeli nelida nelly nerea nicol nicole nidia nieves nilda nina noelia noemi nora norah norma nuria ofelia olga olivia
paloma pamela paola patricia paula paulina paz penelope perla petrona pia pilar priscila rafaela raquel rebeca regina renata reyna rita
roberta rocio romina rosa rosalba rosalia rosalinda rosalva rosana rosangela rosario rosaura rosemary rosita rosmery roxana ruth
sabrina salma salome samanta samantha sandra sara sarah sarahi sarai selena serena shirley silvana silvia simona sofia sol solana
solange soledad sonia soraya stefany stephanie susana tamara tania tatiana teodora teresa teresita tiziana trinidad valentina valeria
vanesa vanessa vera veronica vicenta victoria violeta virginia viviana wendy ximena yamila yamile yamilet yamileth yanet yaneth yesenia
yessica yolanda yovana zaida zoe zulema zulma
`

const DE_ELLOS = `
aaron abel abelardo abelino abraham adalberto adan adolfo adrian agustin alan alberto aldo alejandro alejo alex alexander alexis
alfonso alfredo alonso alvaro amado amador amaro ambrosio americo anastasio anderson andres angel angelo anibal anselmo antonio
apolinar ariel aristides armando arnaldo arturo atilio augusto aurelio axel baltasar bartolome basilio bautista benicio benigno benito
benjamin bernabe bernardino bernardo blas bonifacio boris brandon braulio brayan bruno bryan camilo candido carlo carlos casimiro
cayetano cecilio cesar christian cipriano ciro claudio clemente constantino cornelio cosme crispin cristhian cristian cristobal cruz
dagoberto damaso damian daniel dante dario darwin david delfin demetrio denis diego dimas dionisio domingo donato dorian edgar edgardo
edmundo eduardo edwin efrain efren eladio eleazar elias elio eliseo eloy elvis emanuel emiliano emilio emmanuel enrique erasmo eric
erick erik erikson ernesto esteban eugenio eusebio evan evaristo ever everth ezequiel fabian fabio fabricio facundo fausto federico
felipe felix fermin fernando fidel filemon flavio florencio florentino fortunato francisco franco franklin freddy fredy froilan
fulgencio gabino gabriel gael gaspar gaston genaro geovanny gerardo german geronimo gilberto giovanni gonzalo gregorio grover guido
guillermo gustavo hector henry herberto heriberto hermes hernan hernando hilario hipolito homero horacio huascar hugo humberto ian
ignacio igor ildefonso inocencio isaac isaias isidoro isidro ismael israel italo ivan jacinto jacobo jaime jairo javier jefferson
jeremias jeronimo jesus jhon jhonatan jhonny joaquin joel johan johnny jonas jonatan jonathan jordan jorge jose joselito josue juan
julian julio justino justo juvenal kevin laureano lautaro lazaro leandro leo leon leonardo leonel leonidas leopoldo liam liborio lino
lisandro lorenzo lucas luciano lucio ludovico luis macario manolo manuel marcel marcelino marcelo marcial marco marcos mariano marino
mario marlon martin marvin mateo matias mauricio mauro maximiliano maximo melchor miguel milton misael modesto moises narciso natalio
nathaniel nazario nelson nestor nicanor nicolas noe noel norberto octavio odilon olegario oliver omar orlando oscar osvaldo oswaldo
pablo pancracio pascual pastor patricio paulino paulo pedro pelayo placido porfirio primitivo prudencio rafael raimundo ramiro ramon
randall raul reinaldo remigio renan renato rene reynaldo ricardo richard rigoberto roberto robinson rodolfo rodrigo rogelio roger
roland rolando roman romualdo ronald ronaldo roque rosendo rubelio ruben rudy rufino ruperto sabino salomon salvador samuel sandro
santiago santos saul sebastian segundo sergio severino sigfrido silvano silverio silvestre silvio simon sixto teodoro teodosio teofilo
thiago tiago timoteo tobias tomas toribio tristan ulises urbano valentin valeriano vicente victor victoriano vidal virgilio vladimir
walter washington wilber wilfredo william willian willy wilmer wilson yamil yerko zacarias
`

export const NOMBRES_DE_PILA: ReadonlySet<string> = new Set(
  `${DE_ELLAS} ${DE_ELLOS}`.trim().split(/\s+/u),
)
