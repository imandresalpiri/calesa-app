// Los nombres de pila más comunes en español, en minúscula y sin tildes (así se comparan). Sirven para sacar el nombre de quien escribió el
// suyo todo junto (`nombre-de-pila.ts`). Gana el más largo: junto a un nombre corto van sus formas largas («maria», «mariana»,
// «marianela»), para no cortar ninguno a la mitad.
const DE_ELLAS = `
abigail ada adela adelaida adriana agustina aida ailin ainhoa alba alejandra alexandra alicia alina alma alondra amalia amanda amelia ana
anabel anabela anahi analia andrea angela angelica angelina anita antonella antonia araceli ariana ariadna arlet aurora ayelen azucena
barbara beatriz belen benita berenice bernarda berta betina bianca blanca brenda brigida brisa camila candela candelaria carina carla
carlota carmen carmina carol carolina catalina cecilia celeste celia celina cintia clara claudia clementina concepcion constanza
consuelo coral corina cristina cynthia dafne daiana daisy dalia daniela dayana debora delfina delia denise diana dina dolores dominga
dora dulce edith elba elena eliana elisa elizabeth eloisa elsa elvira emilia emiliana emma encarnacion erica erika ernestina esmeralda
esperanza estefania estela ester esther estrella eugenia eulalia eva evangelina evelin evelyn fabiana fabiola fatima federica felisa
fernanda fiorella flavia flor florencia francisca gabriela gema genoveva georgina geraldine gilda gimena gina giovanna giselle gisela
gladys gloria graciela grecia gretel guadalupe guillermina heidi helena hilda hortensia ignacia ileana ines ingrid irene iris irma
isabel isabela isabella isidora ivana ivette jacinta jacqueline jazmin jenifer jennifer jessica jimena joana johana josefa josefina
jovana juana judith julia juliana julieta karen karina karla katherine katia katiuska kiara laura leila leonor leslie leticia lia
libertad lidia liliana lilian linda lisbeth lizbeth lorena loreto lourdes lucia luciana lucrecia ludmila luisa luisana luna luz mabel
macarena madeleine magali magdalena maite malena manuela mar marcela margarita maria mariam mariana marianela mariangel marianne
maribel maricel maricruz mariela marilin marina marisa marisabel marisel marisol maritza marlene marta martha martina matilde maura
maxima mayra melina melisa melissa mercedes meritxell mia micaela michelle milagros milena mirella miriam mirian mirta moira monica
monserrat nadia nahir nancy naomi natalia natividad nayeli nelida nelly nerea nicol nicole nidia nieves nilda nina noelia noemi nora
norma nuria ofelia olga olivia paloma pamela paola patricia paula paulina paz penelope perla petrona pia pilar priscila rafaela raquel
rebeca regina renata reyna rita roberta rocio romina rosa rosalia rosalinda rosana rosario rosaura rosmery roxana ruth sabrina salma
salome samanta samantha sandra sara sarai selena serena shirley silvana silvia simona sofia sol soledad sonia soraya stefany
stephanie susana tamara tania tatiana teodora teresa tiziana trinidad valentina valeria vanesa vanessa vera veronica vicenta
victoria violeta virginia viviana wendy ximena yamila yanet yaneth yesenia yessica yolanda yovana zaida zoe zulema zulma
`

const DE_ELLOS = `
aaron abel abelardo abraham adalberto adan adolfo adrian agustin alan alberto aldo alejandro alejo alex alexander alexis alfonso alfredo
alonso alvaro amado amador amaro ambrosio americo anastasio anderson andres angel anibal anselmo antonio apolinar ariel aristides
armando arnaldo arturo atilio augusto aurelio axel baltasar bartolome basilio bautista benicio benigno benito benjamin bernabe
bernardino bernardo blas bonifacio boris braulio brandon brayan bruno bryan camilo candido carlos casimiro cayetano cecilio cesar
cipriano ciro claudio clemente constantino cornelio cosme crispin cristian cristobal cruz dagoberto damaso damian daniel dante dario
david delfin demetrio denis diego dimas dionisio domingo donato dorian edgar edgardo edmundo eduardo edwin efrain efren eladio eleazar
elias elio eliseo eloy elvis emanuel emiliano emilio emmanuel enrique erasmo eric erick ernesto esteban eugenio eusebio evaristo
ever ezequiel fabian fabio fabricio facundo fausto federico felipe felix fermin fernando fidel filemon flavio florencio fortunato
francisco franco franklin freddy fredy froilan fulgencio gabino gabriel gael gaspar gaston genaro geovanny gerardo german geronimo
gilberto giovanni gonzalo gregorio grover guido guillermo gustavo hector henry herberto heriberto hermes hernan hernando hilario
hipolito homero horacio huascar hugo humberto ian ignacio igor ildefonso inocencio isaac isaias isidoro isidro ismael israel italo
ivan jacinto jacobo jaime jairo javier jefferson jeremias jeronimo jesus jhon jhonatan jhonny joaquin joel johan johnny jonas jonatan
jonathan jordan jorge jose josue juan julian julio justino justo juvenal kevin laureano lautaro lazaro leandro leo leonardo
leonel leonidas leopoldo liborio lino lisandro lorenzo lucas luciano lucio ludovico luis macario manolo manuel marcel marcelino
marcelo marcial marco marcos mariano marino mario martin mateo matias mauricio mauro maximiliano maximo melchor miguel milton misael
modesto moises narciso natalio nathaniel nazario nelson nestor nicanor nicolas noe norberto octavio odilon olegario oliver omar
orlando oscar osvaldo oswaldo pablo pancracio pascual pastor patricio paulino paulo pedro pelayo placido porfirio primitivo
prudencio rafael raimundo ramiro ramon randall raul reinaldo remigio renan renato rene reynaldo ricardo richard rigoberto roberto
robinson rodolfo rodrigo rogelio roger roland rolando roman romualdo ronald ronaldo roque rosendo rubelio ruben rudy rufino ruperto
sabino salomon salvador samuel sandro santiago santos saul sebastian segundo sergio severino sigfrido silvano silverio silvestre
silvio simon sixto teodoro teodosio teofilo thiago tiago timoteo tobias tomas toribio tristan ulises urbano valentin valeriano vicente
victor victoriano vidal virgilio vladimir walter washington wilber wilfredo william willian willy wilmer wilson yamil yerko zacarias
`

export const NOMBRES_DE_PILA: ReadonlySet<string> = new Set(
  `${DE_ELLAS} ${DE_ELLOS}`.trim().split(/\s+/u),
)
